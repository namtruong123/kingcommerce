namespace KingCommerce.API.Entities;

public class AuditLog : BaseEntity
{
    public Guid UserId { get; set; }

    public string Action { get; set; } = string.Empty;

    public string EntityName { get; set; } = string.Empty;

    public string EntityId { get; set; } = string.Empty;

    public string OldValues { get; set; } = string.Empty; // JSON

    public string NewValues { get; set; } = string.Empty; // JSON

    public string ChangedColumns { get; set; } = string.Empty; // CSV

    public string IpAddress { get; set; } = string.Empty;

    public string UserAgent { get; set; } = string.Empty;

    public string TraceId { get; set; } = string.Empty; // X-Trace-Id header

    public string CorrelationId { get; set; } = string.Empty; // X-Correlation-Id header for distributed tracing

    public User? User { get; set; }
}
