using Microsoft.AspNetCore.Mvc;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/client-errors")]
public class ClientErrorsController : ControllerBase
{
    private readonly ILogger<ClientErrorsController> _logger;

    public ClientErrorsController(ILogger<ClientErrorsController> logger)
    {
        _logger = logger;
    }

    [HttpPost]
    [RequestSizeLimit(32_000)]
    public IActionResult Log(ClientErrorDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Message))
            return BadRequest(new { message = "Message is required" });

        _logger.LogWarning(
            "Frontend error: {Message}. Url={Url}; Source={Source}; Component={Component}; UserAgent={UserAgent}; Stack={Stack}",
            dto.Message,
            dto.Url,
            dto.Source,
            dto.Component,
            Request.Headers.UserAgent.ToString(),
            dto.Stack);

        return Accepted(new { ok = true });
    }
}

public class ClientErrorDto
{
    public string Message { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public string Source { get; set; } = "frontend";
    public string Component { get; set; } = string.Empty;
    public string Stack { get; set; } = string.Empty;
}
