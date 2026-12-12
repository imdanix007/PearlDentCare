using PearlDentCare.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace PearlDentCare.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Doctor> Doctors => Set<Doctor>();
    public DbSet<Patient> Patients => Set<Patient>();
    public DbSet<TreatmentType> TreatmentTypes => Set<TreatmentType>();
    public DbSet<ProcedurePlanItem> ProcedurePlanItems => Set<ProcedurePlanItem>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<Expense> Expenses => Set<Expense>();
    public DbSet<ClinicSettings> ClinicSettings => Set<ClinicSettings>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Doctor>(entity =>
        {
            entity.ToTable("doctors");
            entity.Property(e => e.Name).HasMaxLength(150).IsRequired();
            entity.Property(e => e.Specialty).HasMaxLength(120);
            entity.Property(e => e.Phone).HasMaxLength(30);
            entity.Property(e => e.ColorTag).HasMaxLength(20);
        });

        modelBuilder.Entity<Patient>(entity =>
        {
            entity.ToTable("patients");
            entity.Property(e => e.FullName).HasMaxLength(150).IsRequired();
            entity.Property(e => e.Phone).HasMaxLength(30).IsRequired();
            entity.Property(e => e.PhoneNormalized).HasMaxLength(30).IsRequired();
            entity.HasIndex(e => e.PhoneNormalized);
            entity.HasIndex(e => e.FullName);
        });

        modelBuilder.Entity<TreatmentType>(entity =>
        {
            entity.ToTable("treatment_types");
            entity.Property(e => e.Name).HasMaxLength(150).IsRequired();
            entity.Property(e => e.DefaultFee).HasPrecision(12, 2);
        });

        modelBuilder.Entity<ProcedurePlanItem>(entity =>
        {
            entity.ToTable("procedure_plan_items");
            entity.Property(e => e.ProcedureName).HasMaxLength(200).IsRequired();
            entity.Property(e => e.ToothNumber).HasMaxLength(40);
            entity.Property(e => e.EstimatedFee).HasPrecision(12, 2);
            entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30);

            entity.HasOne(e => e.Patient)
                .WithMany(p => p.ProcedurePlanItems)
                .HasForeignKey(e => e.PatientId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Doctor)
                .WithMany()
                .HasForeignKey(e => e.DoctorId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.TreatmentType)
                .WithMany()
                .HasForeignKey(e => e.TreatmentTypeId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Appointment>(entity =>
        {
            entity.ToTable("appointments");
            entity.Property(e => e.ReasonForVisit).HasMaxLength(250);
            entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30);
            entity.Property(e => e.PaymentStatus).HasConversion<string>().HasMaxLength(30);
            entity.Property(e => e.ToothNumber).HasMaxLength(40);
            entity.Property(e => e.TotalFee).HasPrecision(12, 2);
            entity.Property(e => e.Discount).HasPrecision(12, 2);
            entity.Property(e => e.NetFee).HasPrecision(12, 2);
            entity.Property(e => e.AmountPaid).HasPrecision(12, 2);

            entity.HasIndex(e => new { e.DoctorId, e.ScheduledStart });
            entity.HasIndex(e => e.ScheduledStart);

            entity.HasOne(e => e.Patient)
                .WithMany(p => p.Appointments)
                .HasForeignKey(e => e.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.Doctor)
                .WithMany(d => d.Appointments)
                .HasForeignKey(e => e.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.TreatmentType)
                .WithMany()
                .HasForeignKey(e => e.TreatmentTypeId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.ProcedurePlanItem)
                .WithMany()
                .HasForeignKey(e => e.ProcedurePlanItemId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Payment>(entity =>
        {
            entity.ToTable("payments");
            entity.Property(e => e.Amount).HasPrecision(12, 2);
            entity.Property(e => e.PaymentMethod).HasConversion<string>().HasMaxLength(30);
            entity.Property(e => e.ReferenceNumber).HasMaxLength(100);
            entity.Property(e => e.RecordedByRole).HasMaxLength(40);
            entity.Property(e => e.RecordedByName).HasMaxLength(150);
            entity.HasIndex(e => e.RecordedAt);

            entity.HasOne(e => e.Appointment)
                .WithMany(a => a.Payments)
                .HasForeignKey(e => e.AppointmentId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Patient)
                .WithMany(p => p.Payments)
                .HasForeignKey(e => e.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.Doctor)
                .WithMany()
                .HasForeignKey(e => e.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Expense>(entity =>
        {
            entity.ToTable("expenses");
            entity.Property(e => e.Category).HasMaxLength(80).IsRequired();
            entity.Property(e => e.Description).HasMaxLength(250).IsRequired();
            entity.Property(e => e.Vendor).HasMaxLength(150);
            entity.Property(e => e.Amount).HasPrecision(12, 2);
            entity.Property(e => e.PaymentMethod).HasConversion<string>().HasMaxLength(30);
            entity.HasIndex(e => e.ExpenseDate);
        });

        modelBuilder.Entity<ClinicSettings>(entity =>
        {
            entity.ToTable("clinic_settings");
            entity.Property(e => e.ClinicName).HasMaxLength(200).IsRequired();
            entity.Property(e => e.CurrencySymbol).HasMaxLength(10).IsRequired();
        });
    }
}
