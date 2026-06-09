using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;

namespace KingCommerce.API.Controllers;

[ApiController]
[Authorize]
[Route("api/admin/uploads")]
public class AdminUploadController : ControllerBase
{
    private static readonly HashSet<string> AllowedFolders = new(StringComparer.OrdinalIgnoreCase)
    {
        "products",
        "brands",
        "banners",
        "news",
        "chat"
    };

    private readonly IWebHostEnvironment _environment;

    public AdminUploadController(IWebHostEnvironment environment)
    {
        _environment = environment;
    }

    [HttpPost("{folder}")]
    [RequestSizeLimit(10_000_000)]
    public async Task<IActionResult> Upload(string folder, [FromForm] IFormFile? file)
    {
        if (!AllowedFolders.Contains(folder))
            return BadRequest(new { message = "Invalid upload folder" });

        if (file is null)
            return BadRequest(new { message = "File is required" });

        if (file.Length == 0)
            return BadRequest(new { message = "File is empty" });

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        var allowedExtensions = folder.Equals("chat", StringComparison.OrdinalIgnoreCase)
            ? new[] { ".jpg", ".jpeg", ".png", ".webp", ".gif", ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".txt", ".csv", ".zip" }
            : new[] { ".jpg", ".jpeg", ".png", ".webp", ".svg" };

        if (!allowedExtensions.Contains(extension))
            return BadRequest(new { message = "Unsupported file type" });

        var uploadFolder = Path.Combine(GetFrontendPublicUploadsPath(), folder);
        Directory.CreateDirectory(uploadFolder);

        var fileName = ShouldOptimizeJpeg(folder, extension)
            ? $"{Guid.NewGuid():N}.jpg"
            : $"{Guid.NewGuid():N}{extension}";
        var filePath = Path.Combine(uploadFolder, fileName);

        if (ShouldOptimizeJpeg(folder, extension))
        {
            await OptimizeJpegAsync(file, filePath);
        }
        else
        {
            await using var stream = System.IO.File.Create(filePath);
            await file.CopyToAsync(stream);
        }

        return Ok(new { url = $"/uploads/{folder}/{fileName}" });
    }

    private static bool ShouldOptimizeJpeg(string folder, string extension)
    {
        if (folder.Equals("chat", StringComparison.OrdinalIgnoreCase))
            return false;

        return extension is ".jpg" or ".jpeg";
    }

    private static async Task OptimizeJpegAsync(IFormFile file, string filePath)
    {
        await using var input = file.OpenReadStream();
        using var image = Image.FromStream(input, useEmbeddedColorManagement: false, validateImageData: false);
        const int maxDimension = 1800;
        var ratio = Math.Min(1d, maxDimension / (double)Math.Max(image.Width, image.Height));
        var width = Math.Max(1, (int)Math.Round(image.Width * ratio));
        var height = Math.Max(1, (int)Math.Round(image.Height * ratio));

        using var bitmap = new Bitmap(width, height);
        bitmap.SetResolution(72, 72);
        using (var graphics = Graphics.FromImage(bitmap))
        {
            graphics.CompositingMode = CompositingMode.SourceCopy;
            graphics.CompositingQuality = CompositingQuality.HighQuality;
            graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
            graphics.SmoothingMode = SmoothingMode.HighQuality;
            graphics.PixelOffsetMode = PixelOffsetMode.HighQuality;
            graphics.DrawImage(image, 0, 0, width, height);
        }

        var encoder = ImageCodecInfo.GetImageDecoders().FirstOrDefault(codec => codec.FormatID == ImageFormat.Jpeg.Guid);
        if (encoder is null)
        {
            bitmap.Save(filePath, ImageFormat.Jpeg);
            return;
        }

        using var encoderParameters = new EncoderParameters(1);
        encoderParameters.Param[0] = new EncoderParameter(Encoder.Quality, 82L);
        bitmap.Save(filePath, encoder, encoderParameters);
    }

    private string GetFrontendPublicUploadsPath()
    {
        var current = new DirectoryInfo(_environment.ContentRootPath);
        DirectoryInfo? matchedRoot = null;

        while (current is not null)
        {
            var frontendPath = Path.Combine(current.FullName, "frontend");
            if (System.IO.File.Exists(Path.Combine(frontendPath, "package.json"))
                && Directory.Exists(Path.Combine(frontendPath, "public")))
            {
                matchedRoot = current;
            }

            current = current.Parent;
        }

        if (matchedRoot is not null)
            return Path.Combine(matchedRoot.FullName, "frontend", "public", "uploads");

        return Path.GetFullPath(Path.Combine(_environment.ContentRootPath, "..", "..", "frontend", "public", "uploads"));
    }
}
