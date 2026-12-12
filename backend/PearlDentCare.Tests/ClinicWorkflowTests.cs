using PearlDentCare.Api.Controllers;
using PearlDentCare.Api.Data;
using PearlDentCare.Api.DTOs;
using PearlDentCare.Api.Models;
using PearlDentCare.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace PearlDentCare.Tests;

public class ClinicWorkflowTests
{
    private static AppDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public async Task ReceptionistBooking_PreventsDoubleBooking_UnlessAllowOverlap()
    {
        await using var db = CreateDbContext();
        await SeedData.EnsureSeededAsync(db);

        var doctor = await db.Doctors.FirstAsync();
        var treatment = await db.TreatmentTypes.FirstAsync();
        var scheduling = new SchedulingService(db);
        var controller = new AppointmentsController(db, scheduling);

        var slotStart = DateTimeOffset.UtcNow.AddDays(2).Date.AddHours(10);
        var req1 = new CreateAppointmentRequest(
            null,
            new InlineNewPatientRequest("Test Patient One", "+91 90000 11111", null, "Female", null),
            doctor.Id,
            treatment.Id,
            null,
            "Checkup",
            new DateTimeOffset(slotStart, TimeSpan.Zero),
            30,
            "Phone booking",
            false,
            null
        );

        var res1 = await controller.Create(req1);
        Assert.IsType<CreatedAtActionResult>(res1.Result);

        var req2 = new CreateAppointmentRequest(
            null,
            new InlineNewPatientRequest("Test Patient Two", "+91 90000 22222", null, "Male", null),
            doctor.Id,
            treatment.Id,
            null,
            "Overlap Attempt",
            new DateTimeOffset(slotStart.AddMinutes(15), TimeSpan.Zero),
            30,
            null,
            false,
            null
        );

        var res2 = await controller.Create(req2);
        Assert.IsType<ConflictObjectResult>(res2.Result);

        var reqOverride = req2 with { AllowOverlap = true };
        var res3 = await controller.Create(reqOverride);
        Assert.IsType<CreatedAtActionResult>(res3.Result);
    }

    [Fact]
    public async Task CompleteConsultation_HandlesPartialFee_ProcedurePlan_NextVisit_AndFollowUpPayment()
    {
        await using var db = CreateDbContext();
        await SeedData.EnsureSeededAsync(db);

        var doctor = await db.Doctors.FirstAsync();
        var patient = await db.Patients.FirstAsync();
        var treatment = await db.TreatmentTypes.FirstAsync(t => t.DefaultFee == 4500m);

        var appt = new Appointment
        {
            PatientId = patient.Id,
            DoctorId = doctor.Id,
            TreatmentTypeId = treatment.Id,
            ReasonForVisit = treatment.Name,
            ScheduledStart = DateTimeOffset.UtcNow.AddHours(1),
            ScheduledEnd = DateTimeOffset.UtcNow.AddHours(2),
            Status = AppointmentStatus.InConsultation
        };
        db.Appointments.Add(appt);
        await db.SaveChangesAsync();

        var scheduling = new SchedulingService(db);
        var apptsController = new AppointmentsController(db, scheduling);

        var nextSlot = DateTimeOffset.UtcNow.AddDays(7);
        var completeReq = new CompleteAppointmentRequest(
            treatment.Id,
            treatment.Name,
            "#36",
            "RCT finished, crown planned next week",
            4500m,
            500m,
            "Repeat patient discount",
            2500m,
            PaymentMethod.UPI,
            "UPI-998877",
            "Partial payment at clinic",
            "Doctor",
            doctor.Name,
            false,
            new[]
            {
                new NewPlanItemInput(doctor.Id, null, "Zirconia Crown", "#36", 8000m, "Crown impression", DateOnly.FromDateTime(nextSlot.UtcDateTime))
            },
            DateOnly.FromDateTime(nextSlot.UtcDateTime),
            "Crown prep",
            new NextVisitInput(doctor.Id, null, null, "Zirconia Crown Prep", nextSlot, 45, "Booked from completion", false)
        );

        var completeResult = await apptsController.Complete(appt.Id, completeReq);
        var okResult = Assert.IsType<OkObjectResult>(completeResult.Result);
        var dto = Assert.IsType<AppointmentDto>(okResult.Value);

        Assert.Equal(AppointmentStatus.Completed, dto.Status);
        Assert.Equal(4000m, dto.NetFee);
        Assert.Equal(2500m, dto.AmountPaid);
        Assert.Equal(1500m, dto.BalanceDue);
        Assert.Equal(PaymentStatus.Partial, dto.PaymentStatus);
        Assert.True(dto.FollowUpBooked);
        Assert.NotNull(dto.NextAppointmentId);

        var nextAppt = await db.Appointments.FindAsync(dto.NextAppointmentId);
        Assert.NotNull(nextAppt);
        Assert.Equal("Zirconia Crown Prep", nextAppt!.ReasonForVisit);

        var paymentsController = new PaymentsController(db);
        var settleResult = await paymentsController.Collect(new CollectPaymentRequest(
            appt.Id,
            1500m,
            PaymentMethod.Cash,
            null,
            "Balance settled at reception",
            "Receptionist",
            "Front Desk"
        ));
        Assert.IsType<OkObjectResult>(settleResult.Result);

        var refreshed = await db.Appointments.FindAsync(appt.Id);
        Assert.Equal(4000m, refreshed!.AmountPaid);
        Assert.Equal(PaymentStatus.Paid, refreshed.PaymentStatus);
    }

    [Fact]
    public async Task AccountingSummary_ReconcilesPaymentsAndExpenses()
    {
        await using var db = CreateDbContext();
        await SeedData.EnsureSeededAsync(db);

        var accounting = new AccountingService(db);
        var istOffset = TimeSpan.FromMinutes(330);
        var todayIst = DateOnly.FromDateTime(DateTimeOffset.UtcNow.ToOffset(istOffset).DateTime);

        var summary = await accounting.GetSummaryAsync(todayIst, todayIst, 330);

        // Seeded payments: 1200 (UPI) + 2500 (Cash) = 3700
        // Seeded expenses: 1800 + 950 = 2750
        Assert.Equal(3700m, summary.TotalCollected);
        Assert.Equal(2750m, summary.TotalExpenses);
        Assert.Equal(950m, summary.NetIncome);
        Assert.Equal(2000m, summary.TotalOutstandingDues);
    }
}
