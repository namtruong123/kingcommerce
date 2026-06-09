using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using KingCommerce.API.Entities;

namespace KingCommerce.API.Helpers;

public static class ProductSearchHelper
{
    private static readonly Regex NonSearchChars = new("[^a-z0-9]+", RegexOptions.Compiled | RegexOptions.CultureInvariant);
    private static readonly Regex MultiSpace = new("\\s+", RegexOptions.Compiled | RegexOptions.CultureInvariant);

    private static readonly Dictionary<string, string[]> AliasMap = new(StringComparer.OrdinalIgnoreCase)
    {
        ["hub"] = new[] { "hub", "dock", "adapter", "bo chuyen", "bo chuyen doi", "mo rong cong" },
        ["dock"] = new[] { "dock", "hub", "adapter", "bo chuyen", "bo chuyen doi" },
        ["adapter"] = new[] { "adapter", "hub", "dock", "bo chuyen", "bo chuyen doi" },
        ["lan"] = new[] { "lan", "rj45", "ethernet", "network", "mang" },
        ["rj45"] = new[] { "rj45", "lan", "ethernet", "mang" },
        ["usb-a"] = new[] { "usb a", "usb-a", "usba", "usb type a", "type a" },
        ["usba"] = new[] { "usb a", "usb-a", "usba", "usb type a", "type a" },
        ["usb-c"] = new[] { "usb c", "usb-c", "usbc", "type c", "type-c", "usb type c" },
        ["usbc"] = new[] { "usb c", "usb-c", "usbc", "type c", "type-c", "usb type c" },
        ["type-c"] = new[] { "usb c", "usb-c", "usbc", "type c", "type-c", "usb type c" },
        ["hdmi"] = new[] { "hdmi", "high definition multimedia" },
        ["dp"] = new[] { "dp", "displayport", "display port" },
        ["displayport"] = new[] { "displayport", "display port", "dp" },
        ["vga"] = new[] { "vga" },
        ["kvm"] = new[] { "kvm", "switch kvm", "bo chuyen kvm" },
        ["sac"] = new[] { "sac", "charger", "adapter sac", "cu sac" },
        ["ban phim"] = new[] { "ban phim", "keyboard", "phim co" },
        ["chuot"] = new[] { "chuot", "mouse" },
        ["khong day"] = new[] { "khong day", "wireless", "bluetooth", "2.4g", "2.4ghz" },
        ["co day"] = new[] { "co day", "wired", "usb" }
    };

    public static ProductSearchQuery CreateQuery(string? value)
    {
        var normalized = Normalize(value);
        var compact = Compact(normalized);
        var tokens = normalized
            .Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(x => x.Length >= 2)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(12)
            .ToList();

        var expanded = new HashSet<string>(tokens, StringComparer.OrdinalIgnoreCase);
        AddPhraseAlias(normalized, expanded);

        foreach (var token in tokens.ToList())
        {
            if (AliasMap.TryGetValue(token, out var aliases))
            {
                foreach (var alias in aliases)
                    expanded.Add(Normalize(alias));
            }
        }

        return new ProductSearchQuery(
            Raw: value?.Trim() ?? string.Empty,
            Normalized: normalized,
            Compact: compact,
            Tokens: tokens,
            ExpandedTerms: expanded.Where(x => !string.IsNullOrWhiteSpace(x)).Take(36).ToList()
        );
    }

    public static int ScoreProduct(Product product, ProductSearchQuery query, bool includeHidden = false)
    {
        if (string.IsNullOrWhiteSpace(query.Normalized))
            return 0;

        var searchText = BuildProductSearchText(product);
        var compactSearchText = Compact(searchText);
        var score = 0;

        if (includeHidden || string.Equals(product.Status, "active", StringComparison.OrdinalIgnoreCase))
            score += 8;

        if (product.Stock > 0 || product.ProductVariants.Any(x => x.Stock > 0))
            score += 35;

        if (product.OriginalPrice.HasValue && product.OriginalPrice > product.Price)
            score += 6;

        score += Math.Min(24, Math.Max(0, product.SoldCount / 20));
        score += product.Rating.HasValue ? (int)Math.Round(product.Rating.Value * 2) : 0;

        var productCodeCompact = Compact(product.ProductCode);
        if (!string.IsNullOrWhiteSpace(productCodeCompact) && productCodeCompact.Contains(query.Compact))
            score += 140;

        if (product.ProductVariants.Any(v => Compact(v.Sku).Contains(query.Compact)))
            score += 130;

        if (!string.IsNullOrWhiteSpace(query.Compact) && compactSearchText.Contains(query.Compact))
            score += 80;

        if (ContainsNormalized(searchText, query.Normalized))
            score += 55;

        var tokenMatches = query.Tokens.Count(token => ContainsNormalized(searchText, token) || compactSearchText.Contains(Compact(token)));
        if (query.Tokens.Count > 0)
            score += tokenMatches * 22;

        if (tokenMatches == query.Tokens.Count && query.Tokens.Count >= 2)
            score += 75;

        var aliasMatches = query.ExpandedTerms.Count(term => ContainsNormalized(searchText, term) || compactSearchText.Contains(Compact(term)));
        score += Math.Min(aliasMatches * 8, 64);

        if (LooksLikeHubNeed(query) && LooksLikeHubProduct(searchText))
            score += 95;

        return score;
    }

    public static bool IsMatch(Product product, ProductSearchQuery query)
    {
        if (string.IsNullOrWhiteSpace(query.Normalized))
            return true;

        var score = ScoreProduct(product, query);
        if (score >= 70)
            return true;

        var searchText = BuildProductSearchText(product);
        var compactSearchText = Compact(searchText);
        return query.Tokens.All(token => ContainsNormalized(searchText, token) || compactSearchText.Contains(Compact(token)));
    }

    public static List<string> SuggestKeywords(ProductSearchQuery query)
    {
        var suggestions = new List<string>();
        var normalized = query.Normalized;

        if (LooksLikeHubNeed(query))
            suggestions.AddRange(new[] { "hub hdmi lan usb-a", "hub type-c hdmi lan", "dock usb-c rj45 hdmi" });

        if (normalized.Contains("hdmi"))
            suggestions.AddRange(new[] { "cap hdmi", "bo chuyen hdmi", "hub hdmi" });

        if (normalized.Contains("ban phim") || normalized.Contains("keyboard"))
            suggestions.AddRange(new[] { "ban phim co day", "ban phim bluetooth", "ban phim gaming" });

        if (normalized.Contains("chuot") || normalized.Contains("mouse"))
            suggestions.AddRange(new[] { "chuot gaming", "chuot khong day", "chuot bluetooth" });

        if (normalized.Contains("sac") || normalized.Contains("charger"))
            suggestions.AddRange(new[] { "sac nhanh 65w", "cu sac unitek", "adapter sac type-c" });

        return suggestions.Distinct(StringComparer.OrdinalIgnoreCase).Take(6).ToList();
    }

    public static string Normalize(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return string.Empty;

        var lower = value.Trim().ToLowerInvariant()
            .Replace('đ', 'd')
            .Replace('Đ', 'd')
            .Replace("usbtype", "usb type")
            .Replace("typec", "type c")
            .Replace("type-c", "type c")
            .Replace("usbc", "usb c")
            .Replace("usb-c", "usb c")
            .Replace("usba", "usb a")
            .Replace("usb-a", "usb a");

        var decomposed = lower.Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(decomposed.Length);
        foreach (var c in decomposed)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
                builder.Append(c);
        }

        var cleaned = NonSearchChars.Replace(builder.ToString().Normalize(NormalizationForm.FormC), " ");
        return MultiSpace.Replace(cleaned, " ").Trim();
    }

    public static string Compact(string? value)
    {
        return NonSearchChars.Replace(Normalize(value), string.Empty);
    }

    public static string BuildProductSearchText(Product product)
    {
        var parts = new List<string?>
        {
            product.Name,
            product.Slug,
            product.ProductCode,
            product.ShortDescription,
            product.Specs,
            product.Description,
            product.Brand?.Name,
            product.Brand?.Slug,
            product.Category?.Name,
            product.Category?.Slug
        };

        parts.AddRange(product.Specifications.Select(x => $"{x.GroupName} {x.Name} {x.Value}"));
        parts.AddRange(product.ProductVariants.Select(x => $"{x.Sku} {x.Name}"));

        return Normalize(string.Join(" ", parts.Where(x => !string.IsNullOrWhiteSpace(x))));
    }

    private static void AddPhraseAlias(string normalized, HashSet<string> expanded)
    {
        foreach (var pair in AliasMap)
        {
            var key = Normalize(pair.Key);
            if (!ContainsNormalized(normalized, key))
                continue;

            foreach (var alias in pair.Value)
                expanded.Add(Normalize(alias));
        }
    }

    private static bool LooksLikeHubNeed(ProductSearchQuery query)
    {
        var text = query.Normalized;
        return (text.Contains("hub") || text.Contains("dock") || text.Contains("adapter") || text.Contains("bo chuyen"))
            && text.Contains("hdmi")
            && (text.Contains("lan") || text.Contains("rj45") || text.Contains("ethernet"))
            && (text.Contains("usb a") || text.Contains("usba") || text.Contains("usb"));
    }

    private static bool LooksLikeHubProduct(string searchText)
    {
        return (searchText.Contains("hub") || searchText.Contains("dock") || searchText.Contains("bo chuyen") || searchText.Contains("adapter"))
            && searchText.Contains("hdmi")
            && (searchText.Contains("lan") || searchText.Contains("rj45") || searchText.Contains("ethernet"))
            && searchText.Contains("usb");
    }

    private static bool ContainsNormalized(string haystack, string needle)
    {
        if (string.IsNullOrWhiteSpace(needle))
            return false;

        return haystack.Contains(Normalize(needle), StringComparison.OrdinalIgnoreCase);
    }
}

public sealed record ProductSearchQuery(
    string Raw,
    string Normalized,
    string Compact,
    List<string> Tokens,
    List<string> ExpandedTerms);
