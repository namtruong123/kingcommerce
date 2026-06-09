using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace KingCommerce.API.Migrations
{
    /// <inheritdoc />
    public partial class SyncProductVariantAdminFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            AddColumnIfMissing(migrationBuilder, "Image", "longtext NULL");
            AddColumnIfMissing(migrationBuilder, "IsDefault", "tinyint(1) NOT NULL DEFAULT 0");
            AddColumnIfMissing(migrationBuilder, "OriginalPrice", "decimal(65,30) NULL");
            AddColumnIfMissing(migrationBuilder, "Status", "longtext NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            DropColumnIfExists(migrationBuilder, "Image");
            DropColumnIfExists(migrationBuilder, "IsDefault");
            DropColumnIfExists(migrationBuilder, "OriginalPrice");
            DropColumnIfExists(migrationBuilder, "Status");
        }

        private static void AddColumnIfMissing(MigrationBuilder migrationBuilder, string columnName, string columnDefinition)
        {
            migrationBuilder.Sql($@"
SET @column_exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'ProductVariants'
      AND COLUMN_NAME = '{columnName}'
);
SET @sql := IF(
    @column_exists = 0,
    'ALTER TABLE `ProductVariants` ADD COLUMN `{columnName}` {columnDefinition}',
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;");
        }

        private static void DropColumnIfExists(MigrationBuilder migrationBuilder, string columnName)
        {
            migrationBuilder.Sql($@"
SET @column_exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'ProductVariants'
      AND COLUMN_NAME = '{columnName}'
);
SET @sql := IF(
    @column_exists = 1,
    'ALTER TABLE `ProductVariants` DROP COLUMN `{columnName}`',
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;");
        }
    }
}
