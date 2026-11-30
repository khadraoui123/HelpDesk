using Microsoft.AspNetCore.Http;

namespace HelpDesk.Services;

public interface IRequestAttachmentService
{
    Task<string?> SaveScreenshotAsync(IFormFile? file);
    Task DeleteAsync(string? relativePath);
}

public sealed class RequestAttachmentService : IRequestAttachmentService
{
    public const long MaxBytes = 5L * 1024 * 1024;
    private const string UrlPrefix = "/uploads/requests/";
    private static readonly string[] AllowedExtensions = { ".png", ".jpg", ".jpeg", ".webp", ".gif" };

    private readonly IWebHostEnvironment _environment;

    public RequestAttachmentService(IWebHostEnvironment environment)
    {
        _environment = environment;
    }

    public async Task<string?> SaveScreenshotAsync(IFormFile? file)
    {
        if (file is null || file.Length == 0)
        {
            return null;
        }

        if (file.Length > MaxBytes)
        {
            throw new InvalidDataException("La capture d'écran ne doit pas dépasser 5 Mo.");
        }

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (Array.IndexOf(AllowedExtensions, extension) < 0)
        {
            throw new InvalidDataException("La capture d'écran doit être une image PNG, JPG, WEBP ou GIF.");
        }

        await using var input = file.OpenReadStream();
        var header = new byte[12];
        var read = await input.ReadAsync(header.AsMemory(0, header.Length));
        if (!HasImageSignature(header, read, extension))
        {
            throw new InvalidDataException("La capture d'écran doit être une image PNG, JPG, WEBP ou GIF.");
        }

        input.Position = 0;

        var directory = Path.Combine(WebRoot, "uploads", "requests");
        Directory.CreateDirectory(directory);

        var fileName = Guid.NewGuid().ToString("N") + extension;
        var path = Path.Combine(directory, fileName);
        await using var output = new FileStream(
            path, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, FileOptions.Asynchronous);
        await input.CopyToAsync(output);

        return UrlPrefix + fileName;
    }

    public Task DeleteAsync(string? relativePath)
    {
        if (string.IsNullOrWhiteSpace(relativePath)
            || !relativePath.StartsWith(UrlPrefix, StringComparison.Ordinal))
        {
            return Task.CompletedTask;
        }

        var fileName = relativePath.Substring(UrlPrefix.Length);
        if (string.IsNullOrEmpty(fileName) || fileName.Contains('/') || fileName.Contains('\\'))
        {
            return Task.CompletedTask;
        }

        var path = Path.Combine(WebRoot, "uploads", "requests", fileName);
        if (File.Exists(path))
        {
            try
            {
                File.Delete(path);
            }
            catch (IOException)
            {
                // A stale thumbnail should never fail an already committed delete.
            }
            catch (UnauthorizedAccessException)
            {
                // Same: cleanup is best-effort after the database write succeeds.
            }
        }

        return Task.CompletedTask;
    }

    private string WebRoot => _environment.WebRootPath ?? Path.Combine(AppContext.BaseDirectory, "wwwroot");

    private static bool HasImageSignature(byte[] header, int read, string extension)
    {
        switch (extension)
        {
            case ".png":
                return read >= 8
                    && header[0] == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47
                    && header[4] == 0x0D && header[5] == 0x0A && header[6] == 0x1A && header[7] == 0x0A;
            case ".jpg":
            case ".jpeg":
                return read >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF;
            case ".gif":
                return read >= 6
                    && header[0] == 0x47 && header[1] == 0x49 && header[2] == 0x46
                    && header[3] == 0x38 && (header[4] == 0x37 || header[4] == 0x39) && header[5] == 0x61;
            case ".webp":
                return read >= 12
                    && header[0] == 0x52 && header[1] == 0x49 && header[2] == 0x46 && header[3] == 0x46
                    && header[8] == 0x57 && header[9] == 0x45 && header[10] == 0x42 && header[11] == 0x50;
            default:
                return false;
        }
    }
}
