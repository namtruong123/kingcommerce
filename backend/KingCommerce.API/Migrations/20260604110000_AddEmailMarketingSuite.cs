using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace KingCommerce.API.Migrations
{
    public partial class AddEmailMarketingSuite : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "NewsletterSubscribers",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    Email = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    Phone = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    FullName = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    Source = table.Column<string>(type: "varchar(80)", maxLength: 80, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    Status = table.Column<string>(type: "varchar(40)", maxLength: 40, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    Preferences = table.Column<string>(type: "varchar(300)", maxLength: 300, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    ConsentText = table.Column<string>(type: "varchar(600)", maxLength: 600, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    ConsentAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    UnsubscribedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    LastEmailSentAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    SentCount = table.Column<int>(type: "int", nullable: false),
                    Note = table.Column<string>(type: "longtext", nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    IsDeleted = table.Column<bool>(type: "tinyint(1)", nullable: false)
                },
                constraints: table => table.PrimaryKey("PK_NewsletterSubscribers", x => x.Id))
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "EmailTemplates",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    Key = table.Column<string>(type: "varchar(120)", maxLength: 120, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    Name = table.Column<string>(type: "varchar(220)", maxLength: 220, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    Category = table.Column<string>(type: "varchar(80)", maxLength: 80, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    Subject = table.Column<string>(type: "varchar(260)", maxLength: 260, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    PreviewText = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    HtmlBody = table.Column<string>(type: "longtext", nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    PlainTextBody = table.Column<string>(type: "longtext", nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    IsDefault = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    IsActive = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    IsDeleted = table.Column<bool>(type: "tinyint(1)", nullable: false)
                },
                constraints: table => table.PrimaryKey("PK_EmailTemplates", x => x.Id))
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "EmailCampaigns",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    Name = table.Column<string>(type: "varchar(220)", maxLength: 220, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    Subject = table.Column<string>(type: "varchar(260)", maxLength: 260, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    PreviewText = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    TemplateId = table.Column<Guid>(type: "char(36)", nullable: true, collation: "ascii_general_ci"),
                    Segment = table.Column<string>(type: "varchar(80)", maxLength: 80, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    Status = table.Column<string>(type: "varchar(40)", maxLength: 40, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    ScheduledAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    SentAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    RecipientCount = table.Column<int>(type: "int", nullable: false),
                    SentCount = table.Column<int>(type: "int", nullable: false),
                    FailedCount = table.Column<int>(type: "int", nullable: false),
                    OpenCount = table.Column<int>(type: "int", nullable: false),
                    ClickCount = table.Column<int>(type: "int", nullable: false),
                    AbTestEnabled = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    VariantASubject = table.Column<string>(type: "varchar(260)", maxLength: 260, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    VariantBSubject = table.Column<string>(type: "varchar(260)", maxLength: 260, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    WinningVariant = table.Column<string>(type: "varchar(20)", maxLength: 20, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    IsDeleted = table.Column<bool>(type: "tinyint(1)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EmailCampaigns", x => x.Id);
                    table.ForeignKey("FK_EmailCampaigns_EmailTemplates_TemplateId", x => x.TemplateId, "EmailTemplates", "Id", onDelete: ReferentialAction.SetNull);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "EmailAutomationWorkflows",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    Name = table.Column<string>(type: "varchar(220)", maxLength: 220, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    Trigger = table.Column<string>(type: "varchar(80)", maxLength: 80, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    Segment = table.Column<string>(type: "varchar(80)", maxLength: 80, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    DelayMinutes = table.Column<int>(type: "int", nullable: false),
                    TemplateId = table.Column<Guid>(type: "char(36)", nullable: true, collation: "ascii_general_ci"),
                    IsActive = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    LastRunAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    IsDeleted = table.Column<bool>(type: "tinyint(1)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EmailAutomationWorkflows", x => x.Id);
                    table.ForeignKey("FK_EmailAutomationWorkflows_EmailTemplates_TemplateId", x => x.TemplateId, "EmailTemplates", "Id", onDelete: ReferentialAction.SetNull);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "EmailQueueItems",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    CampaignId = table.Column<Guid>(type: "char(36)", nullable: true, collation: "ascii_general_ci"),
                    TemplateId = table.Column<Guid>(type: "char(36)", nullable: true, collation: "ascii_general_ci"),
                    RecipientEmail = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    Subject = table.Column<string>(type: "varchar(260)", maxLength: 260, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    PreviewText = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    HtmlBody = table.Column<string>(type: "longtext", nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    PlainTextBody = table.Column<string>(type: "longtext", nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    Status = table.Column<string>(type: "varchar(40)", maxLength: 40, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    ScheduledAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    SentAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    AttemptCount = table.Column<int>(type: "int", nullable: false),
                    LastError = table.Column<string>(type: "longtext", nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    IsDeleted = table.Column<bool>(type: "tinyint(1)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EmailQueueItems", x => x.Id);
                    table.ForeignKey("FK_EmailQueueItems_EmailCampaigns_CampaignId", x => x.CampaignId, "EmailCampaigns", "Id", onDelete: ReferentialAction.SetNull);
                    table.ForeignKey("FK_EmailQueueItems_EmailTemplates_TemplateId", x => x.TemplateId, "EmailTemplates", "Id", onDelete: ReferentialAction.SetNull);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "EmailTrackingEvents",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    CampaignId = table.Column<Guid>(type: "char(36)", nullable: true, collation: "ascii_general_ci"),
                    QueueItemId = table.Column<Guid>(type: "char(36)", nullable: true, collation: "ascii_general_ci"),
                    SubscriberId = table.Column<Guid>(type: "char(36)", nullable: true, collation: "ascii_general_ci"),
                    Email = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    EventType = table.Column<string>(type: "varchar(40)", maxLength: 40, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    Url = table.Column<string>(type: "longtext", nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    UserAgent = table.Column<string>(type: "varchar(600)", maxLength: 600, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    IpAddress = table.Column<string>(type: "varchar(80)", maxLength: 80, nullable: false).Annotation("MySql:CharSet", "utf8mb4"),
                    OccurredAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    IsDeleted = table.Column<bool>(type: "tinyint(1)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EmailTrackingEvents", x => x.Id);
                    table.ForeignKey("FK_EmailTrackingEvents_EmailCampaigns_CampaignId", x => x.CampaignId, "EmailCampaigns", "Id", onDelete: ReferentialAction.SetNull);
                    table.ForeignKey("FK_EmailTrackingEvents_EmailQueueItems_QueueItemId", x => x.QueueItemId, "EmailQueueItems", "Id", onDelete: ReferentialAction.SetNull);
                    table.ForeignKey("FK_EmailTrackingEvents_NewsletterSubscribers_SubscriberId", x => x.SubscriberId, "NewsletterSubscribers", "Id", onDelete: ReferentialAction.SetNull);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex("IX_EmailTemplates_Key", "EmailTemplates", "Key", unique: true);
            migrationBuilder.CreateIndex("IX_EmailTemplates_Category_IsActive", "EmailTemplates", new[] { "Category", "IsActive" });
            migrationBuilder.CreateIndex("IX_EmailCampaigns_Status_ScheduledAt", "EmailCampaigns", new[] { "Status", "ScheduledAt" });
            migrationBuilder.CreateIndex("IX_EmailCampaigns_TemplateId", "EmailCampaigns", "TemplateId");
            migrationBuilder.CreateIndex("IX_EmailAutomationWorkflows_IsActive_Trigger", "EmailAutomationWorkflows", new[] { "IsActive", "Trigger" });
            migrationBuilder.CreateIndex("IX_EmailAutomationWorkflows_TemplateId", "EmailAutomationWorkflows", "TemplateId");
            migrationBuilder.CreateIndex("IX_EmailQueueItems_Status_ScheduledAt_CreatedAt", "EmailQueueItems", new[] { "Status", "ScheduledAt", "CreatedAt" });
            migrationBuilder.CreateIndex("IX_EmailQueueItems_CampaignId", "EmailQueueItems", "CampaignId");
            migrationBuilder.CreateIndex("IX_EmailQueueItems_TemplateId", "EmailQueueItems", "TemplateId");
            migrationBuilder.CreateIndex("IX_EmailTrackingEvents_CampaignId_EventType_OccurredAt", "EmailTrackingEvents", new[] { "CampaignId", "EventType", "OccurredAt" });
            migrationBuilder.CreateIndex("IX_EmailTrackingEvents_QueueItemId", "EmailTrackingEvents", "QueueItemId");
            migrationBuilder.CreateIndex("IX_EmailTrackingEvents_SubscriberId", "EmailTrackingEvents", "SubscriberId");
            migrationBuilder.CreateIndex("IX_NewsletterSubscribers_Email", "NewsletterSubscribers", "Email", unique: true);
            migrationBuilder.CreateIndex("IX_NewsletterSubscribers_Source", "NewsletterSubscribers", "Source");
            migrationBuilder.CreateIndex("IX_NewsletterSubscribers_Status_CreatedAt", "NewsletterSubscribers", new[] { "Status", "CreatedAt" });
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(name: "EmailTrackingEvents");
            migrationBuilder.DropTable(name: "EmailAutomationWorkflows");
            migrationBuilder.DropTable(name: "EmailQueueItems");
            migrationBuilder.DropTable(name: "EmailCampaigns");
            migrationBuilder.DropTable(name: "EmailTemplates");
            migrationBuilder.DropTable(name: "NewsletterSubscribers");
        }
    }
}
