using System.Net;
using System.Text.Json;
using KingCommerce.API.Helpers;

namespace KingCommerce.API.Middlewares;

public class ExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionMiddleware> _logger;

    public ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception occurred");
            await HandleExceptionAsync(context, ex);
        }
    }

    private static Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        context.Response.ContentType = "application/json";

        var response = exception switch
        {
            KeyNotFoundException => new
            {
                statusCode = (int)HttpStatusCode.NotFound,
                message = exception.Message
            },
            ArgumentException => new
            {
                statusCode = (int)HttpStatusCode.BadRequest,
                message = exception.Message
            },
            InvalidOperationException => new
            {
                statusCode = (int)HttpStatusCode.BadRequest,
                message = exception.Message
            },
            UnauthorizedAccessException => new
            {
                statusCode = (int)HttpStatusCode.Unauthorized,
                message = exception.Message
            },
            _ => new
            {
                statusCode = (int)HttpStatusCode.InternalServerError,
                message = "An unexpected error occurred. Please try again later."
            }
        };

        context.Response.StatusCode = response.statusCode;

        var apiResponse = new
        {
            success = false,
            message = response.message,
            data = (object?)null
        };

        return context.Response.WriteAsync(JsonSerializer.Serialize(apiResponse));
    }
}
