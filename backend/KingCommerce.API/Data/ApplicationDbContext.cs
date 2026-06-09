using System.Security.Claims;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using KingCommerce.API.Entities;

namespace KingCommerce.API.Data;

public class ApplicationDbContext : DbContext
{
    private readonly IHttpContextAccessor? _httpContextAccessor;

    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options, IHttpContextAccessor? httpContextAccessor = null)
        : base(options)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    public DbSet<Product> Products => Set<Product>();

    public DbSet<Category> Categories => Set<Category>();

    public DbSet<Brand> Brands => Set<Brand>();

    public DbSet<Banner> Banners => Set<Banner>();

    public DbSet<HomepageSection> HomepageSections => Set<HomepageSection>();

    public DbSet<ProductImage> ProductImages => Set<ProductImage>();

    public DbSet<ProductVariant> ProductVariants => Set<ProductVariant>();

    public DbSet<ProductAttribute> ProductAttributes => Set<ProductAttribute>();

    public DbSet<ProductAttributeValue> ProductAttributeValues => Set<ProductAttributeValue>();

    public DbSet<User> Users => Set<User>();

    public DbSet<Role> Roles => Set<Role>();

    public DbSet<Permission> Permissions => Set<Permission>();

    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();

    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    public DbSet<UserAddress> UserAddresses => Set<UserAddress>();

    public DbSet<Cart> Carts => Set<Cart>();

    public DbSet<CartItem> CartItems => Set<CartItem>();

    public DbSet<Wishlist> Wishlists => Set<Wishlist>();

    public DbSet<Order> Orders => Set<Order>();

    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    public DbSet<InventoryTransaction> InventoryTransactions => Set<InventoryTransaction>();

    public DbSet<PaymentTransaction> PaymentTransactions => Set<PaymentTransaction>();

    public DbSet<Voucher> Vouchers => Set<Voucher>();

    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    public DbSet<NewsArticle> NewsArticles => Set<NewsArticle>();

    public DbSet<OrderTracking> OrderTrackings => Set<OrderTracking>();

    public DbSet<TrackingEvent> TrackingEvents => Set<TrackingEvent>();

    public DbSet<Notification> Notifications => Set<Notification>();

    public DbSet<ChatConversation> ChatConversations => Set<ChatConversation>();

    public DbSet<ChatMessage> ChatMessages => Set<ChatMessage>();

    public DbSet<CrmCustomerProfile> CrmCustomerProfiles => Set<CrmCustomerProfile>();

    public DbSet<CrmActivity> CrmActivities => Set<CrmActivity>();

    public DbSet<MarketingCampaign> MarketingCampaigns => Set<MarketingCampaign>();

    public DbSet<PriceChangeHistory> PriceChangeHistories => Set<PriceChangeHistory>();

    public DbSet<NewsletterSubscriber> NewsletterSubscribers => Set<NewsletterSubscriber>();

    public DbSet<EmailTemplate> EmailTemplates => Set<EmailTemplate>();

    public DbSet<EmailCampaign> EmailCampaigns => Set<EmailCampaign>();

    public DbSet<EmailQueueItem> EmailQueueItems => Set<EmailQueueItem>();

    public DbSet<EmailAutomationWorkflow> EmailAutomationWorkflows => Set<EmailAutomationWorkflow>();

    public DbSet<EmailTrackingEvent> EmailTrackingEvents => Set<EmailTrackingEvent>();

    public DbSet<SearchQueryLog> SearchQueryLogs => Set<SearchQueryLog>();

    public DbSet<Quotation> Quotations => Set<Quotation>();

    public DbSet<QuotationItem> QuotationItems => Set<QuotationItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(
            typeof(ApplicationDbContext).Assembly
        );

        modelBuilder.Entity<ProductVariant>(entity =>
        {
            entity.Property(x => x.Sku).HasColumnName("SKU");
            entity.Property(x => x.Image).HasColumnType("longtext");
            entity.Property(x => x.Status).HasColumnType("longtext");
            entity.Property(x => x.OriginalPrice).HasColumnType("decimal(65,30)");
        });

        modelBuilder.Entity<Product>(entity =>
        {
            entity.Property(x => x.OverviewHtml).HasColumnType("longtext");
            entity.Property(x => x.OverviewJson).HasColumnType("longtext");
        });

        modelBuilder.Entity<NewsArticle>(entity =>
        {
            entity.HasIndex(x => x.Slug).IsUnique();
            entity.Property(x => x.Title).HasMaxLength(220);
            entity.Property(x => x.Slug).HasMaxLength(240);
            entity.Property(x => x.Excerpt).HasMaxLength(600);
            entity.Property(x => x.Category).HasMaxLength(120);
            entity.Property(x => x.Author).HasMaxLength(120);
            entity.Property(x => x.ThumbnailUrl).HasMaxLength(500);
            entity.Property(x => x.ContentHtml).HasColumnType("longtext");
            entity.Property(x => x.Tags).HasColumnType("longtext");
        });

        modelBuilder.Entity<Banner>(entity =>
        {
            entity.HasIndex(x => new { x.Position, x.IsActive, x.SortOrder });
            entity.Property(x => x.Title).HasMaxLength(200);
            entity.Property(x => x.Subtitle).HasMaxLength(600);
            entity.Property(x => x.Position).HasMaxLength(120);
            entity.Property(x => x.ButtonText).HasMaxLength(80);
            entity.Property(x => x.ImageUrl).HasColumnType("longtext");
            entity.Property(x => x.LinkUrl).HasColumnType("longtext");
        });

        modelBuilder.Entity<OrderTracking>(entity =>
        {
            entity.HasIndex(x => x.OrderId).IsUnique();
            entity.HasIndex(x => x.TrackingNumber);
            entity.Property(x => x.TrackingNumber).HasMaxLength(100);
            entity.Property(x => x.Carrier).HasMaxLength(100);
            entity.Property(x => x.CarrierUrl).HasMaxLength(500);
            entity.Property(x => x.Status).HasMaxLength(60);
            entity.Property(x => x.CurrentLocation).HasMaxLength(240);
            entity.HasOne(x => x.Order)
                .WithOne(x => x.Tracking)
                .HasForeignKey<OrderTracking>(x => x.OrderId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<TrackingEvent>(entity =>
        {
            entity.HasIndex(x => new { x.OrderTrackingId, x.EventTime });
            entity.Property(x => x.Status).HasMaxLength(120);
            entity.Property(x => x.Location).HasMaxLength(240);
            entity.Property(x => x.Description).HasMaxLength(600);
        });

        modelBuilder.Entity<Notification>(entity =>
        {
            entity.HasIndex(x => new { x.UserId, x.IsRead, x.CreatedAt });
            entity.Property(x => x.Type).HasMaxLength(80);
            entity.Property(x => x.Title).HasMaxLength(180);
            entity.Property(x => x.Message).HasMaxLength(800);
            entity.Property(x => x.Data).HasColumnType("longtext");
        });

        modelBuilder.Entity<ChatConversation>(entity =>
        {
            entity.HasIndex(x => x.AccessToken).IsUnique();
            entity.HasIndex(x => new { x.Status, x.LastMessageAt });
            entity.Property(x => x.CustomerName).HasMaxLength(200);
            entity.Property(x => x.CustomerPhone).HasMaxLength(50);
            entity.Property(x => x.CustomerEmail).HasMaxLength(200);
            entity.Property(x => x.AccessToken).HasMaxLength(120);
            entity.Property(x => x.Status).HasMaxLength(40);
            entity.Property(x => x.InternalNote).HasColumnType("longtext");
            entity.Property(x => x.RatingComment).HasMaxLength(800);
            entity.HasOne(x => x.AssignedAdmin)
                .WithMany(x => x.AssignedChatConversations)
                .HasForeignKey(x => x.AssignedAdminId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<ChatMessage>(entity =>
        {
            entity.HasIndex(x => new { x.ConversationId, x.CreatedAt });
            entity.Property(x => x.SenderType).HasMaxLength(40);
            entity.Property(x => x.SenderName).HasMaxLength(200);
            entity.Property(x => x.Body).HasMaxLength(2400);
            entity.Property(x => x.AttachmentType).HasMaxLength(40);
            entity.Property(x => x.AttachmentJson).HasColumnType("longtext");
            entity.HasOne(x => x.Conversation)
                .WithMany(x => x.Messages)
                .HasForeignKey(x => x.ConversationId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.SenderUser)
                .WithMany(x => x.SentChatMessages)
                .HasForeignKey(x => x.SenderUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<CrmCustomerProfile>(entity =>
        {
            entity.HasIndex(x => x.CustomerKey).IsUnique();
            entity.HasIndex(x => new { x.Stage, x.Priority, x.NextActionAt });
            entity.Property(x => x.CustomerKey).HasMaxLength(220);
            entity.Property(x => x.Stage).HasMaxLength(40);
            entity.Property(x => x.Priority).HasMaxLength(40);
            entity.Property(x => x.Owner).HasMaxLength(160);
            entity.Property(x => x.Source).HasMaxLength(80);
            entity.Property(x => x.Note).HasColumnType("longtext");
            entity.Property(x => x.TagsJson).HasColumnType("longtext");
            entity.Property(x => x.ExpectedValue).HasColumnType("decimal(18,2)");
        });

        modelBuilder.Entity<CrmActivity>(entity =>
        {
            entity.HasIndex(x => new { x.CrmCustomerProfileId, x.CreatedAt });
            entity.HasIndex(x => new { x.DueAt, x.CompletedAt });
            entity.Property(x => x.Type).HasMaxLength(60);
            entity.Property(x => x.Title).HasMaxLength(220);
            entity.Property(x => x.Description).HasColumnType("longtext");
            entity.HasOne(x => x.CrmCustomerProfile)
                .WithMany(x => x.Activities)
                .HasForeignKey(x => x.CrmCustomerProfileId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.CreatedByUser)
                .WithMany()
                .HasForeignKey(x => x.CreatedByUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<MarketingCampaign>(entity =>
        {
            entity.HasIndex(x => new { x.IsActive, x.IsFlashSale, x.StartDate, x.EndDate });
            entity.Property(x => x.Name).HasMaxLength(220);
            entity.Property(x => x.Scope).HasMaxLength(40);
            entity.Property(x => x.VoucherCode).HasMaxLength(80);
            entity.Property(x => x.Badge).HasMaxLength(120);
            entity.Property(x => x.Description).HasColumnType("longtext");
            entity.Property(x => x.LandingPageUrl).HasColumnType("longtext");
            entity.Property(x => x.ProductIds).HasColumnType("longtext");
            entity.Property(x => x.CategoryIds).HasColumnType("longtext");
            entity.Property(x => x.BrandIds).HasColumnType("longtext");
            entity.Property(x => x.VariantIds).HasColumnType("longtext");
        });

        modelBuilder.Entity<PriceChangeHistory>(entity =>
        {
            entity.HasIndex(x => new { x.ProductId, x.ProductVariantId, x.ChangedAt });
            entity.HasIndex(x => new { x.CampaignId, x.ChangedAt });
            entity.Property(x => x.ProductName).HasMaxLength(260);
            entity.Property(x => x.VariantName).HasMaxLength(260);
            entity.Property(x => x.Sku).HasMaxLength(120);
            entity.Property(x => x.OldBadge).HasMaxLength(120);
            entity.Property(x => x.NewBadge).HasMaxLength(120);
            entity.Property(x => x.Reason).HasMaxLength(500);
            entity.Property(x => x.ChangedBy).HasMaxLength(160);
            entity.Property(x => x.OldPrice).HasColumnType("decimal(18,2)");
            entity.Property(x => x.NewPrice).HasColumnType("decimal(18,2)");
            entity.Property(x => x.OldOriginalPrice).HasColumnType("decimal(18,2)");
            entity.Property(x => x.NewOriginalPrice).HasColumnType("decimal(18,2)");
            entity.Property(x => x.DiscountPercent).HasColumnType("decimal(9,2)");
        });

        modelBuilder.Entity<Voucher>(entity =>
        {
            entity.Property(x => x.PromotionMode).HasMaxLength(40);
            entity.Property(x => x.ComboProductIds).HasColumnType("longtext");
            entity.Property(x => x.GiftProductIds).HasColumnType("longtext");
            entity.Property(x => x.ComboPrice).HasColumnType("decimal(18,2)");
        });

        modelBuilder.Entity<NewsletterSubscriber>(entity =>
        {
            entity.HasIndex(x => x.Email).IsUnique();
            entity.HasIndex(x => new { x.Status, x.CreatedAt });
            entity.HasIndex(x => x.Source);
            entity.Property(x => x.Email).HasMaxLength(200);
            entity.Property(x => x.Phone).HasMaxLength(50);
            entity.Property(x => x.FullName).HasMaxLength(200);
            entity.Property(x => x.Source).HasMaxLength(80);
            entity.Property(x => x.Status).HasMaxLength(40);
            entity.Property(x => x.Preferences).HasMaxLength(300);
            entity.Property(x => x.ConsentText).HasMaxLength(600);
            entity.Property(x => x.Note).HasColumnType("longtext");
        });

        modelBuilder.Entity<EmailTemplate>(entity =>
        {
            entity.HasIndex(x => x.Key).IsUnique();
            entity.HasIndex(x => new { x.Category, x.IsActive });
            entity.Property(x => x.Key).HasMaxLength(120);
            entity.Property(x => x.Name).HasMaxLength(220);
            entity.Property(x => x.Category).HasMaxLength(80);
            entity.Property(x => x.Subject).HasMaxLength(260);
            entity.Property(x => x.PreviewText).HasMaxLength(500);
            entity.Property(x => x.HtmlBody).HasColumnType("longtext");
            entity.Property(x => x.PlainTextBody).HasColumnType("longtext");
        });

        modelBuilder.Entity<EmailCampaign>(entity =>
        {
            entity.HasIndex(x => new { x.Status, x.ScheduledAt });
            entity.HasIndex(x => x.TemplateId);
            entity.Property(x => x.Name).HasMaxLength(220);
            entity.Property(x => x.Subject).HasMaxLength(260);
            entity.Property(x => x.PreviewText).HasMaxLength(500);
            entity.Property(x => x.Segment).HasMaxLength(80);
            entity.Property(x => x.Status).HasMaxLength(40);
            entity.Property(x => x.VariantASubject).HasMaxLength(260);
            entity.Property(x => x.VariantBSubject).HasMaxLength(260);
            entity.Property(x => x.WinningVariant).HasMaxLength(20);
            entity.HasOne(x => x.Template)
                .WithMany()
                .HasForeignKey(x => x.TemplateId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<EmailQueueItem>(entity =>
        {
            entity.HasIndex(x => new { x.Status, x.ScheduledAt, x.CreatedAt });
            entity.HasIndex(x => x.CampaignId);
            entity.HasIndex(x => x.TemplateId);
            entity.Property(x => x.RecipientEmail).HasMaxLength(200);
            entity.Property(x => x.Subject).HasMaxLength(260);
            entity.Property(x => x.PreviewText).HasMaxLength(500);
            entity.Property(x => x.HtmlBody).HasColumnType("longtext");
            entity.Property(x => x.PlainTextBody).HasColumnType("longtext");
            entity.Property(x => x.Status).HasMaxLength(40);
            entity.Property(x => x.LastError).HasColumnType("longtext");
            entity.HasOne(x => x.Campaign)
                .WithMany()
                .HasForeignKey(x => x.CampaignId)
                .OnDelete(DeleteBehavior.SetNull);
            entity.HasOne(x => x.Template)
                .WithMany()
                .HasForeignKey(x => x.TemplateId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<EmailAutomationWorkflow>(entity =>
        {
            entity.HasIndex(x => new { x.IsActive, x.Trigger });
            entity.HasIndex(x => x.TemplateId);
            entity.Property(x => x.Name).HasMaxLength(220);
            entity.Property(x => x.Trigger).HasMaxLength(80);
            entity.Property(x => x.Segment).HasMaxLength(80);
            entity.HasOne(x => x.Template)
                .WithMany()
                .HasForeignKey(x => x.TemplateId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<EmailTrackingEvent>(entity =>
        {
            entity.HasIndex(x => new { x.CampaignId, x.EventType, x.OccurredAt });
            entity.HasIndex(x => x.QueueItemId);
            entity.HasIndex(x => x.SubscriberId);
            entity.Property(x => x.Email).HasMaxLength(200);
            entity.Property(x => x.EventType).HasMaxLength(40);
            entity.Property(x => x.Url).HasColumnType("longtext");
            entity.Property(x => x.UserAgent).HasMaxLength(600);
            entity.Property(x => x.IpAddress).HasMaxLength(80);
            entity.HasOne(x => x.Campaign)
                .WithMany()
                .HasForeignKey(x => x.CampaignId)
                .OnDelete(DeleteBehavior.SetNull);
            entity.HasOne(x => x.QueueItem)
                .WithMany()
                .HasForeignKey(x => x.QueueItemId)
                .OnDelete(DeleteBehavior.SetNull);
            entity.HasOne(x => x.Subscriber)
                .WithMany()
                .HasForeignKey(x => x.SubscriberId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<SearchQueryLog>(entity =>
        {
            entity.HasIndex(x => new { x.Scope, x.NormalizedQuery, x.CreatedAt });
            entity.HasIndex(x => new { x.ResultCount, x.CreatedAt });
            entity.Property(x => x.Query).HasMaxLength(300);
            entity.Property(x => x.NormalizedQuery).HasMaxLength(300);
            entity.Property(x => x.Scope).HasMaxLength(40);
            entity.Property(x => x.SuggestedKeywords).HasMaxLength(800);
            entity.Property(x => x.SuggestedProductIds).HasMaxLength(1200);
            entity.Property(x => x.IpAddress).HasMaxLength(80);
            entity.Property(x => x.UserAgent).HasMaxLength(600);
        });

        modelBuilder.Entity<Quotation>(entity =>
        {
            entity.HasIndex(x => x.QuoteCode).IsUnique();
            entity.HasIndex(x => x.PublicToken).IsUnique();
            entity.HasIndex(x => new { x.Status, x.ValidUntil });
            entity.Property(x => x.QuoteCode).HasMaxLength(40);
            entity.Property(x => x.PublicToken).HasMaxLength(120);
            entity.Property(x => x.Status).HasMaxLength(40);
            entity.Property(x => x.TemplateType).HasMaxLength(40);
            entity.Property(x => x.CustomerName).HasMaxLength(220);
            entity.Property(x => x.CustomerPhone).HasMaxLength(60);
            entity.Property(x => x.CustomerEmail).HasMaxLength(220);
            entity.Property(x => x.CompanyName).HasMaxLength(260);
            entity.Property(x => x.TaxCode).HasMaxLength(80);
            entity.Property(x => x.BillingAddress).HasMaxLength(600);
            entity.Property(x => x.ShippingAddress).HasMaxLength(600);
            entity.Property(x => x.Note).HasColumnType("longtext");
            entity.Property(x => x.SubTotal).HasColumnType("decimal(18,2)");
            entity.Property(x => x.DiscountAmount).HasColumnType("decimal(18,2)");
            entity.Property(x => x.VatPercent).HasColumnType("decimal(9,2)");
            entity.Property(x => x.VatAmount).HasColumnType("decimal(18,2)");
            entity.Property(x => x.ShippingFee).HasColumnType("decimal(18,2)");
            entity.Property(x => x.TotalAmount).HasColumnType("decimal(18,2)");
            entity.HasOne(x => x.ConvertedOrder)
                .WithMany()
                .HasForeignKey(x => x.ConvertedOrderId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<QuotationItem>(entity =>
        {
            entity.HasIndex(x => x.QuotationId);
            entity.Property(x => x.ProductName).HasMaxLength(320);
            entity.Property(x => x.ProductCode).HasMaxLength(120);
            entity.Property(x => x.Thumbnail).HasColumnType("longtext");
            entity.Property(x => x.UnitPrice).HasColumnType("decimal(18,2)");
            entity.Property(x => x.DiscountPercent).HasColumnType("decimal(9,2)");
            entity.Property(x => x.DiscountAmount).HasColumnType("decimal(18,2)");
            entity.Property(x => x.LineTotal).HasColumnType("decimal(18,2)");
            entity.Property(x => x.Note).HasMaxLength(600);
            entity.HasOne(x => x.Quotation)
                .WithMany(x => x.Items)
                .HasForeignKey(x => x.QuotationId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Product)
                .WithMany()
                .HasForeignKey(x => x.ProductId)
                .OnDelete(DeleteBehavior.SetNull);
            entity.HasOne(x => x.ProductVariant)
                .WithMany()
                .HasForeignKey(x => x.ProductVariantId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // Global soft delete query filters - exclude IsDeleted = true by default
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            if (typeof(BaseEntity).IsAssignableFrom(entityType.ClrType))
            {
                var parameter = System.Linq.Expressions.Expression.Parameter(entityType.ClrType, "x");
                var property = System.Linq.Expressions.Expression.Property(parameter, "IsDeleted");
                var filter = System.Linq.Expressions.Expression.Lambda(
                    System.Linq.Expressions.Expression.Not(property),
                    parameter
                );
                modelBuilder.Entity(entityType.ClrType).HasQueryFilter(filter);
            }
        }

        base.OnModelCreating(modelBuilder);
    }

    public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var auditEntries = BuildAuditEntries();
        var result = await base.SaveChangesAsync(cancellationToken);

        if (auditEntries.Count > 0)
        {
            AuditLogs.AddRange(auditEntries);
            await base.SaveChangesAsync(cancellationToken);
        }

        return result;
    }

    private List<AuditLog> BuildAuditEntries()
    {
        var context = _httpContextAccessor?.HttpContext;
        var userIdValue = context?.User.FindFirst("userId")?.Value
            ?? context?.User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (!Guid.TryParse(userIdValue, out var userId) || userId == Guid.Empty)
            return [];

        var ipAddress = context?.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
        var userAgent = context?.Request.Headers["User-Agent"].ToString() ?? "Unknown";
        var traceId = context?.Request.Headers["X-Trace-Id"].ToString();
        if (string.IsNullOrWhiteSpace(traceId))
            traceId = context?.TraceIdentifier ?? Guid.NewGuid().ToString();

        var correlationId = context?.Request.Headers["X-Correlation-Id"].ToString();
        if (string.IsNullOrWhiteSpace(correlationId))
            correlationId = Guid.NewGuid().ToString();

        return ChangeTracker.Entries()
            .Where(entry =>
                entry.Entity is BaseEntity
                && entry.Entity is not AuditLog
                && entry.Entity is not RefreshToken
                && entry.State is EntityState.Added or EntityState.Modified or EntityState.Deleted)
            .Select(entry =>
            {
                var oldValues = new Dictionary<string, object?>();
                var newValues = new Dictionary<string, object?>();
                var changedColumns = new List<string>();

                foreach (var property in entry.Properties)
                {
                    if (property.Metadata.IsPrimaryKey())
                        continue;

                    var propertyName = property.Metadata.Name;

                    if (entry.State == EntityState.Added)
                    {
                        newValues[propertyName] = property.CurrentValue;
                        changedColumns.Add(propertyName);
                    }
                    else if (entry.State == EntityState.Deleted)
                    {
                        oldValues[propertyName] = property.OriginalValue;
                        changedColumns.Add(propertyName);
                    }
                    else if (property.IsModified)
                    {
                        oldValues[propertyName] = property.OriginalValue;
                        newValues[propertyName] = property.CurrentValue;
                        changedColumns.Add(propertyName);
                    }
                }

                return new AuditLog
                {
                    UserId = userId,
                    Action = ResolveAuditAction(entry.State, changedColumns),
                    EntityName = entry.Metadata.ClrType.Name,
                    EntityId = ResolveEntityId(entry.Entity),
                    OldValues = oldValues.Count > 0 ? JsonSerializer.Serialize(oldValues) : string.Empty,
                    NewValues = newValues.Count > 0 ? JsonSerializer.Serialize(newValues) : string.Empty,
                    ChangedColumns = string.Join(",", changedColumns.Distinct()),
                    IpAddress = ipAddress,
                    UserAgent = userAgent,
                    TraceId = traceId,
                    CorrelationId = correlationId
                };
            })
            .Where(log => !string.IsNullOrWhiteSpace(log.ChangedColumns))
            .ToList();
    }

    private static string ResolveAuditAction(EntityState state, List<string> changedColumns)
    {
        if (state == EntityState.Added) return "Create";
        if (state == EntityState.Deleted) return "Delete";
        if (changedColumns.Contains(nameof(BaseEntity.IsDeleted))) return "Delete";
        return "Update";
    }

    private static string ResolveEntityId(object entity)
    {
        return entity is BaseEntity baseEntity ? baseEntity.Id.ToString() : string.Empty;
    }
}
