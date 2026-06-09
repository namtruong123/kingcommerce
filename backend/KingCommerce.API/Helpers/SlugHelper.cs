using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace KingCommerce.API.Helpers;

public static class SlugHelper
{
    public static string Create(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return string.Empty;

        var normalized = value.Trim().ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(normalized.Length);

        foreach (var character in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(character) == UnicodeCategory.NonSpacingMark)
                continue;

            builder.Append(character is 'đ' or 'Đ' ? 'd' : character);
        }

        var slug = Regex.Replace(builder.ToString().Normalize(NormalizationForm.FormC), @"[^a-z0-9]+", "-");
        return Regex.Replace(slug.Trim('-'), "-{2,}", "-");
    }
}
