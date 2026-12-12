using System.Security.Cryptography;
using System.Text;
using PearlDentCare.Api.Models;

namespace PearlDentCare.Api.Services;

public static class ClinicHelpers
{
    public static string NormalizePhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
        {
            return string.Empty;
        }

        var digits = new StringBuilder(phone.Length);
        foreach (var ch in phone)
        {
            if (char.IsDigit(ch))
            {
                digits.Append(ch);
            }
        }

        return digits.ToString();
    }

    public static string? HashPin(string? pin)
    {
        if (string.IsNullOrWhiteSpace(pin))
        {
            return null;
        }

        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes($"pearldentcare:{pin.Trim()}"));
        return Convert.ToHexString(bytes);
    }

    public static bool VerifyPin(string? pin, string? storedHash)
    {
        if (string.IsNullOrWhiteSpace(storedHash))
        {
            return true;
        }

        if (string.IsNullOrWhiteSpace(pin))
        {
            return false;
        }

        return string.Equals(HashPin(pin), storedHash, StringComparison.OrdinalIgnoreCase);
    }

    public static PaymentStatus ComputePaymentStatus(decimal netFee, decimal amountPaid)
    {
        if (netFee <= 0)
        {
            return PaymentStatus.Paid;
        }

        if (amountPaid <= 0)
        {
            return PaymentStatus.Unpaid;
        }

        if (amountPaid >= netFee)
        {
            return PaymentStatus.Paid;
        }

        return PaymentStatus.Partial;
    }

    public static string EscapeCsv(string? value)
    {
        if (string.IsNullOrEmpty(value))
        {
            return string.Empty;
        }

        if (value.Contains(',') || value.Contains('"') || value.Contains('\n') || value.Contains('\r'))
        {
            return $"\"{value.Replace("\"", "\"\"")}\"";
        }

        return value;
    }
}
