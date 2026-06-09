import axios from "axios";
import apiClient from "@/lib/api";
import { ChatAttachmentPayload, ChatMessage } from "@/services/support-chat.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5171/api";
const publicClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  children?: AdminCategory[];
}

export interface AdminBrand {
  id: string;
  name: string;
  slug: string;
  logo: string;
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  productCode: string;
  brand: string;
  brandId: string;
  brandSlug: string;
  category: string;
  categoryId: string;
  categorySlug: string;
  specs?: string;
  shortDescription?: string;
  image: string;
  price: number;
  originalPrice?: number;
  rating?: number;
  reviewCount: number;
  soldCount: number;
  badge: string;
  isSale: boolean;
  discountPercent: number;
  stock: number;
  status: string;
  thumbnail: string;
  galleryImages?: string[];
  description?: string;
  overviewHtml?: string;
  overviewJson?: string;
  options?: ProductOption[];
  variants?: ProductVariant[];
  specifications?: ProductSpecification[];
}

export interface ProductSpecification {
  groupName: string;
  name: string;
  value: string;
}

export interface ProductOption {
  id?: string;
  name: string;
  displayName: string;
  values: ProductOptionValue[];
}

export interface ProductOptionValue {
  id?: string;
  value: string;
  displayValue: string;
  colorCode?: string;
}

export interface ProductVariant {
  id?: string;
  name?: string;
  sku: string;
  price: number;
  originalPrice?: number | null;
  stock: number;
  image?: string;
  isDefault: boolean;
  status: string;
  optionValues: string[];
}

export interface ProductPayload {
  name: string;
  slug?: string;
  productCode: string;
  shortDescription?: string;
  description: string;
  overviewHtml?: string;
  overviewJson?: string;
  categoryId: string;
  brandId: string;
  badge?: string;
  status: string;
  image: string;
  galleryImages: string[];
  originalPrice?: number | null;
  rating?: number | null;
  reviewCount: number;
  soldCount: number;
  options: ProductOption[];
  variants: ProductVariant[];
  specifications: ProductSpecification[];
}

export interface ProductExcelImportResult {
  totalRows: number;
  validRows: number;
  created: number;
  updated: number;
  skippedRows: number;
  dryRun: boolean;
  batchId?: string;
  mode?: string;
  errors: Array<{ row: number; productCode: string; message: string }>;
  items?: Array<{
    row: number;
    productCode: string;
    name: string;
    action: "create" | "update" | string;
    categoryId: string;
    brandId: string;
    price: number;
    originalPrice?: number | null;
    stock: number;
    status: string;
    badge: string;
  }>;
}

export interface ProductExcelImportBatch {
  batchId: string;
  changedBy: string;
  importedAt: string;
  created: number;
  updated: number;
  priceChanges: number;
  rolledBack: boolean;
  items: Array<{
    productId: string;
    productName: string;
    sku: string;
    oldPrice: number;
    newPrice: number;
    oldOriginalPrice?: number | null;
    newOriginalPrice?: number | null;
    oldBadge: string;
    newBadge: string;
  }>;
}

export interface ProductExcelImportRollbackResult {
  batchId: string;
  rolledBackProducts: number;
  reversedStockTransactions: number;
}

export interface ProductImportPreview {
  name: string;
  shortDescription: string;
  description: string;
  specifications: ProductSpecification[];
}

export interface ProductBulkUpdatePayload {
  productIds: string[];
  price?: number;
  originalPrice?: number;
  stock?: number;
  status?: string;
  badge?: string | null;
  hasVat?: boolean;
  categoryId?: string;
  brandId?: string;
  reason?: string;
}

export interface ProductQuickEditPayload {
  name: string;
  productCode: string;
  variants: Array<{
    id?: string;
    sku: string;
    price: number;
    originalPrice?: number | null;
  }>;
}

export interface ProductQualityReport {
  total: number;
  needAttention: number;
  averageQualityScore?: number;
  issueSummary?: Array<{
    code: string;
    label: string;
    count: number;
  }>;
  items: Array<{
    id: string;
    name: string;
    productCode: string;
    slug: string;
    categorySlug?: string;
    brandSlug?: string;
    missingImage: boolean;
    missingGallery?: boolean;
    missingSpecs: boolean;
    missingStructuredSpecs?: boolean;
    missingDescription: boolean;
    missingDescriptionSections?: boolean;
    missingVariant: boolean;
    missingProductCode?: boolean;
    invalidSku: boolean;
    invalidVariantData?: boolean;
    invalidSlug?: boolean;
    suspiciousCategory?: boolean;
    suggestedCategorySlug: string;
    parsedSpecCount?: number;
    issues?: string[];
    issueCodes?: string[];
    qualityScore?: number;
    hasIssue: boolean;
    score: number;
  }>;
}

export interface ProductDataNormalizeResult {
  dryRun: boolean;
  requested: number;
  changed: number;
  unchanged: number;
  notFound: number;
  items: Array<{
    id: string;
    name: string;
    productCode: string;
    beforeScore: number;
    afterScore: number;
    suggestedCategorySlug: string;
    changedFields: string[];
    issuesBefore: string[];
  }>;
}

export interface AdminProductSearchResult {
  query: string;
  normalizedQuery: string;
  total: number;
  suggestedKeywords: string[];
  data: AdminProduct[];
}

export interface AdminProductSearchLog {
  query: string;
  normalizedQuery: string;
  scope: string;
  count: number;
  latestAt: string;
  suggestedKeywords: string[];
  suggestedProductIds: string[];
}

export interface ProductCategorySuggestion {
  categoryId?: string | null;
  categorySlug: string;
  categoryName: string;
}

export interface ProductCodeSuggestion {
  productId: string;
  currentProductCode: string;
  suggestedProductCode: string;
  variantSkus: Array<{
    variantId: string;
    currentSku: string;
    suggestedSku: string;
  }>;
}

export interface DataRestoreResult {
  dryRun: boolean;
  categoriesCreated: number;
  categoriesUpdated: number;
  brandsCreated: number;
  brandsUpdated: number;
}

export interface ProductSpecification {
  groupName: string;
  name: string;
  value: string;
}

export interface AdminBanner {
  id: string;
  title: string;
  subtitle: string;
  position: string;
  imageUrl: string;
  linkUrl: string;
  buttonText: string;
  sortOrder: number;
  isActive: boolean;
  openInNewTab: boolean;
  createdAt?: string;
  updatedAt?: string | null;
}

export interface AdminPermission {
  id: string;
  name: string;
}

export interface AdminRole {
  id: string;
  name: string;
  permissions: AdminPermission[];
}

export interface AdminStaffUser {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  isActive: boolean;
  roleId: string;
  roleName: string;
  permissions: string[];
  createdAt: string;
  updatedAt?: string | null;
}

export interface AdminStaffUserPayload {
  fullName: string;
  email: string;
  phoneNumber: string;
  roleId: string;
  isActive: boolean;
  password?: string;
}

export interface HomepageSection {
  id: string;
  key: string;
  title: string;
  payloadJson: string;
  sortOrder: number;
  isActive: boolean;
}

export type MarketingDiscountScope = "category" | "brand" | "product" | "variant";

export interface AdminMarketingCampaign {
  id: string;
  name: string;
  description: string;
  landingPageUrl: string;
  voucherCode: string;
  scope: MarketingDiscountScope;
  discountPercent: number;
  startDate: string;
  endDate: string;
  isFlashSale: boolean;
  isActive: boolean;
  minQuantity: number;
  vipOnly: boolean;
  badge: string;
  productIds: string[];
  categoryIds: string[];
  brandIds: string[];
  variantIds: string[];
  createdAt: string;
  updatedAt?: string | null;
}

export interface MarketingCampaignPayload {
  name: string;
  description: string;
  landingPageUrl: string;
  voucherCode: string;
  scope: MarketingDiscountScope;
  discountPercent: number;
  startDate: string;
  endDate: string;
  isFlashSale: boolean;
  isActive: boolean;
  minQuantity: number;
  vipOnly: boolean;
  badge: string;
  productIds: string[];
  categoryIds: string[];
  brandIds: string[];
  variantIds: string[];
}

export interface MarketingCampaignEmailPayload {
  emails: string[];
  includeRecentCustomers: boolean;
  recentCustomerLimit: number;
  subject: string;
  previewText: string;
}

export interface MarketingCampaignEmailResult {
  recipientCount: number;
  sentCount: number;
  skippedCount: number;
  failedCount: number;
  failedEmails: string[];
  message: string;
}

export interface SmtpDiagnostics {
  host: string;
  port: number;
  username: string;
  fromAddress: string;
  fromName: string;
  adminTo: string;
  enableSsl: boolean;
  hasPassword: boolean;
  logoUrl: string;
}

export interface EmailSendResult {
  success: boolean;
  status: string;
  message: string;
}

export interface AdminManualEmailPayload {
  emails: string[];
  includeSubscribers: boolean;
  includeRecentCustomers: boolean;
  recentCustomerLimit: number;
  subject: string;
  previewText: string;
  htmlBody: string;
  plainTextBody: string;
  mergeTags?: Record<string, string>;
  includeUnsubscribeLink: boolean;
}

export interface AdminEmailSendResult {
  recipientCount: number;
  sentCount: number;
  skippedCount: number;
  failedCount: number;
  failedEmails: string[];
  message: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  phone: string;
  fullName: string;
  source: string;
  status: string;
  preferences: string;
  consentAt: string;
  createdAt: string;
  unsubscribedAt?: string | null;
  lastEmailSentAt?: string | null;
  sentCount: number;
  note: string;
}

export interface NewsletterSubscriberPayload {
  email: string;
  phone: string;
  fullName: string;
  source: string;
  status: string;
  preferences: string;
  note: string;
}

export interface EmailMarketingOverview {
  subscriberCount: number;
  unsubscribedCount: number;
  bouncedCount: number;
  campaignCount: number;
  templateCount: number;
  automationCount: number;
  queuedCount: number;
  sentCount: number;
  failedCount: number;
  openCount: number;
  clickCount: number;
  openRate: number;
  clickRate: number;
}

export interface EmailTemplate {
  id: string;
  key: string;
  name: string;
  category: string;
  subject: string;
  previewText: string;
  htmlBody: string;
  plainTextBody: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
}

export interface EmailTemplatePayload {
  id?: string;
  key: string;
  name: string;
  category: string;
  subject: string;
  previewText: string;
  htmlBody: string;
  plainTextBody: string;
  isDefault: boolean;
  isActive: boolean;
}

export interface EmailCampaign {
  id: string;
  name: string;
  subject: string;
  previewText: string;
  templateId?: string | null;
  templateName: string;
  segment: string;
  status: string;
  scheduledAt?: string | null;
  sentAt?: string | null;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  openCount: number;
  clickCount: number;
  abTestEnabled: boolean;
  variantASubject: string;
  variantBSubject: string;
  winningVariant: string;
  createdAt: string;
  updatedAt?: string | null;
}

export interface EmailCampaignPayload {
  id?: string;
  name: string;
  subject: string;
  previewText: string;
  templateId?: string | null;
  segment: string;
  status: string;
  scheduledAt?: string | null;
  abTestEnabled: boolean;
  variantASubject: string;
  variantBSubject: string;
}

export interface EmailQueueItem {
  id: string;
  campaignId?: string | null;
  campaignName: string;
  templateId?: string | null;
  recipientEmail: string;
  subject: string;
  status: string;
  scheduledAt?: string | null;
  sentAt?: string | null;
  attemptCount: number;
  lastError: string;
  createdAt: string;
  updatedAt?: string | null;
}

export interface EmailAutomationWorkflow {
  id: string;
  name: string;
  trigger: string;
  segment: string;
  delayMinutes: number;
  templateId?: string | null;
  templateName: string;
  isActive: boolean;
  lastRunAt?: string | null;
  createdAt: string;
  updatedAt?: string | null;
}

export interface EmailAutomationWorkflowPayload {
  id?: string;
  name: string;
  trigger: string;
  segment: string;
  delayMinutes: number;
  templateId?: string | null;
  isActive: boolean;
}

export interface EmailTrackingEvent {
  id: string;
  campaignId?: string | null;
  queueItemId?: string | null;
  subscriberId?: string | null;
  email: string;
  eventType: string;
  url: string;
  userAgent: string;
  ipAddress: string;
  occurredAt: string;
}

export interface AdminPriceChangeHistory {
  id: string;
  productId: string;
  productVariantId?: string | null;
  campaignId?: string | null;
  campaignName: string;
  productName: string;
  variantName: string;
  sku: string;
  oldPrice: number;
  newPrice: number;
  oldOriginalPrice?: number | null;
  newOriginalPrice?: number | null;
  oldBadge: string;
  newBadge: string;
  discountPercent: number;
  reason: string;
  changedBy: string;
  changedAt: string;
  rolledBackAt?: string | null;
  isRollback: boolean;
  rolledBackFromId?: string | null;
}

export interface AdminOrderItem {
  id: string;
  productId: string;
  productName: string;
  productCode?: string;
  productThumbnail: string;
  productVariantId?: string | null;
  productVariantName?: string | null;
  quantity: number;
  price: number;
  totalPrice: number;
}

export interface AdminOrder {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  companyName: string;
  shippingAddress: string;
  province: string;
  district: string;
  ward?: string;
  paymentMethod: string;
  shippingMethod: string;
  needInvoice: boolean;
  taxCode: string;
  invoiceAddress?: string;
  invoiceEmail?: string;
  voucherCode: string;
  customerNote: string;
  items: AdminOrderItem[];
  subTotal: number;
  shippingFee: number;
  discountAmount: number;
  totalAmount: number;
  status: number | string;
  paymentStatus: number | string;
  createdAt: string;
  updatedAt?: string | null;
}

export interface AdminQuotationItem {
  id?: string;
  productId?: string | null;
  productVariantId?: string | null;
  productName: string;
  productCode: string;
  thumbnail: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  discountAmount: number;
  lineTotal?: number;
  note: string;
}

export interface AdminQuotation {
  id: string;
  quoteCode: string;
  publicToken: string;
  publicUrl: string;
  status: string;
  templateType: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  companyName: string;
  taxCode: string;
  billingAddress: string;
  shippingAddress: string;
  note: string;
  items: AdminQuotationItem[];
  subTotal: number;
  discountAmount: number;
  vatPercent: number;
  vatAmount: number;
  shippingFee: number;
  totalAmount: number;
  validUntil: string;
  sentAt?: string | null;
  viewedAt?: string | null;
  viewCount: number;
  approvedAt?: string | null;
  convertedOrderId?: string | null;
  createdAt: string;
}

export type AdminQuotationPayload = Omit<AdminQuotation, "id" | "quoteCode" | "publicToken" | "publicUrl" | "subTotal" | "vatAmount" | "totalAmount" | "sentAt" | "viewedAt" | "viewCount" | "approvedAt" | "convertedOrderId" | "createdAt">;

export interface AdminVoucher {
  id: string;
  code: string;
  discountValue: number;
  type: number | string;
  maxDiscountAmount?: number | null;
  minOrderAmount?: number | null;
  usageLimit: number;
  usedCount: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  applicableCategoryIds: string[];
  applicableProductIds: string[];
  applicableBrandIds: string[];
  applicableVariantIds: string[];
  promotionMode: "discount" | "combo" | "buy_x_get_y" | "gift" | string;
  comboProductIds: string[];
  comboPrice?: number | null;
  buyQuantity: number;
  getQuantity: number;
  giftProductIds: string[];
  remainingUsage: number;
}

export interface AdminCustomer {
  id: string;
  userId?: string | null;
  type: "Guest" | "Member" | string;
  name: string;
  phone: string;
  email: string;
  companyName: string;
  lastAddress: string;
  orderCount: number;
  completedOrderCount: number;
  totalSpent: number;
  lastOrderCode: string;
  lastOrderAt: string;
}

export interface AdminCrmActivity {
  id: string;
  type: string;
  title: string;
  description: string;
  dueAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
}

export interface AdminCustomerCrmRecord {
  id: string;
  customerKey: string;
  stage: string;
  priority: string;
  owner: string;
  nextActionAt?: string | null;
  note: string;
  tags: string[];
  lastTouchAt?: string | null;
  source: string;
  expectedValue?: number | null;
  activities: AdminCrmActivity[];
}

export interface AdminCustomerCrmPayload {
  customerKey: string;
  stage: string;
  priority: string;
  owner: string;
  nextActionAt?: string | null;
  note: string;
  tags: string[];
  lastTouchAt?: string | null;
  expectedValue?: number | null;
}

export interface AdminChatConversationSummary {
  id: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  status: string;
  assignedAdminName: string;
  lastMessagePreview: string;
  lastMessageAt: string;
  unreadCustomerMessages: number;
  messageCount: number;
  customerMessageCount: number;
  adminMessageCount: number;
  botMessageCount: number;
  lastCustomerMessageAt?: string | null;
  lastAdminMessageAt?: string | null;
  rating?: number | null;
  ratingComment?: string;
  ratedAt?: string | null;
}

export interface AdminChatConversation extends AdminChatConversationSummary {
  assignedAdminId?: string | null;
  internalNote: string;
  closedAt?: string | null;
  messages: ChatMessage[];
}

export interface UpdateAdminChatPayload {
  status?: string;
  internalNote?: string;
  assignToMe?: boolean;
}

export interface AdminChatProductSuggestion {
  id: string;
  name: string;
  productCode: string;
  brand: string;
  category: string;
  image: string;
  price: number;
  originalPrice?: number | null;
  stock: number;
  score: number;
}

export interface AdminNewsArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  contentHtml: string;
  category: string;
  author: string;
  thumbnailUrl: string;
  tags: string[];
  isPublished: boolean;
  isFeatured: boolean;
  isHotTopic: boolean;
  viewCount: number;
  sortOrder: number;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt?: string | null;
}

export interface NewsArticlePayload {
  title: string;
  slug?: string;
  excerpt: string;
  contentHtml: string;
  category: string;
  author: string;
  thumbnailUrl: string;
  tags: string[];
  isPublished: boolean;
  isFeatured: boolean;
  isHotTopic: boolean;
  sortOrder: number;
  publishedAt?: string | null;
}

export interface AnalyticsOverview {
  period: {
    days: number;
    startDate: string;
    endDate: string;
  };
  kpis: {
    totalRevenue: number;
    revenueGrowthPercent: number;
    totalOrders: number;
    orderGrowthPercent: number;
    averageOrderValue: number;
    activeCustomers: number;
    newCustomers: number;
    totalProducts: number;
    lowStockCount: number;
    outOfStockCount: number;
    inventoryValue: number;
    repeatCustomerCount: number;
    repeatCustomerRate: number;
    stockTurnoverRate: number;
    carryingCost: number;
    abandonedCartRate: number;
    abandonedCartValue: number;
    conversionRate: number;
  };
  orderStatus: Array<{ status: string; count: number }>;
  salesTrend: Array<{ date: string; rawDate?: string; revenue: number; orders: number; aov?: number }>;
  salesForecast: Array<{ date: string; forecastRevenue: number; confidence: number }>;
  topCustomers: Array<{ customerKey: string; name: string; email: string; phone: string; orderCount: number; revenue: number; lastOrderAt: string }>;
  topProducts: Array<{ productId: string; name: string; quantity: number; revenue: number }>;
  slowMovingProducts: Array<{ productId: string; name: string; stock: number; inventoryValue: number; daysWithoutSale?: number }>;
  stockoutsAnalysis: Array<{ productId: string; name: string; soldCount: number; lostRevenueEstimate: number; level: string }>;
  revenueByCategory: Array<{ name: string; revenue: number; quantity: number }>;
  revenueByBrand: Array<{ name: string; revenue: number; quantity: number }>;
  inventoryAlerts: Array<{ productId: string; name: string; stock: number; level: "out" | "critical" | "warning" | string }>;
  inventorySummary: {
    soldQuantity: number;
    availableStock: number;
    stockTurnoverRate: number;
    carryingCost: number;
    slowMovingCount: number;
    stockoutCount: number;
  };
  marketing: {
    campaignRoi: Array<{ campaignId: string; name: string; voucherCode: string; revenue: number; cost: number; roi: number; orders: number; status: string }>;
    trafficSources: Array<{ source: string; orders: number; revenue: number; conversionShare: number }>;
    conversionFunnel: Array<{ stage: string; count: number; rate: number }>;
    emailPerformance: Array<{ campaignId: string; name: string; subject: string; sent: number; opens: number; clicks: number; openRate: number; clickRate: number; status: string }>;
    abandonedCart: { carts: number; rate: number; value: number; averageValue: number };
  };
  customReports: {
    availableDimensions: string[];
    availableMetrics: string[];
    widgets: Array<{ key: string; title: string; type: string }>;
    schedules: Array<{ name: string; frequency: string; channel: string; status: string }>;
  };
}

export interface AdminAuditLog {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  action: string;
  actionLabel: string;
  severity: "low" | "medium" | "high" | string;
  entityName: string;
  entityLabel: string;
  entityId: string;
  changedColumns: string[];
  oldValues: unknown;
  newValues: unknown;
  ipAddress: string;
  userAgent: string;
  traceId: string;
  correlationId: string;
  createdAt: string;
}

export interface AdminAuditLogResponse {
  items: AdminAuditLog[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  summary: {
    total: number;
    today: number;
    last24h: number;
    creates: number;
    updates: number;
    deletes: number;
    highRisk: number;
  };
  filters: {
    actions: Array<{ value: string; count: number }>;
    entities: Array<{ value: string; count: number }>;
    users: Array<{ id: string; name: string; email: string; count: number }>;
  };
}

export interface VoucherPayload {
  code: string;
  discountValue: number;
  type: number;
  maxDiscountAmount?: number | null;
  minOrderAmount: number;
  usageLimit: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  applicableCategoryIds: string[];
  applicableProductIds: string[];
  applicableBrandIds: string[];
  applicableVariantIds: string[];
  promotionMode: "discount" | "combo" | "buy_x_get_y" | "gift" | string;
  comboProductIds: string[];
  comboPrice?: number | null;
  buyQuantity: number;
  getQuantity: number;
  giftProductIds: string[];
}

export const adminService = {
  async getCategories() {
    try {
      const response = await apiClient.get<AdminCategory[] | { data: AdminCategory[] }>("/admin/categories");
      return flattenCategories(unwrapList(response.data));
    } catch (error) {
      const response = await publicClient.get<AdminCategory[] | { data: AdminCategory[] }>("/categories");
      return flattenCategories(unwrapList(response.data));
    }
  },

  async createCategory(payload: Pick<AdminCategory, "name" | "slug">) {
    const response = await apiClient.post<AdminCategory>("/admin/categories", payload);
    return response.data;
  },

  async updateCategory(id: string, payload: Pick<AdminCategory, "name" | "slug">) {
    const response = await apiClient.put<AdminCategory>(`/admin/categories/${id}`, payload);
    return response.data;
  },

  async deleteCategory(id: string) {
    await apiClient.delete(`/admin/categories/${id}`);
  },

  async getBrands() {
    try {
      const response = await apiClient.get<AdminBrand[]>("/admin/brands");
      return response.data;
    } catch (error) {
      const response = await publicClient.get<AdminBrand[]>("/brands");
      return response.data;
    }
  },

  async createBrand(payload: Omit<AdminBrand, "id">) {
    const response = await apiClient.post<AdminBrand>("/admin/brands", payload);
    return response.data;
  },

  async updateBrand(id: string, payload: Omit<AdminBrand, "id">) {
    const response = await apiClient.put<AdminBrand>(`/admin/brands/${id}`, payload);
    return response.data;
  },

  async deleteBrand(id: string) {
    await apiClient.delete(`/admin/brands/${id}`);
  },

  async getProducts() {
    try {
      const response = await apiClient.get<AdminProduct[] | { data: AdminProduct[] }>("/admin/products");
      return unwrapList(response.data);
    } catch (error) {
      const response = await publicClient.get<AdminProduct[] | { data: AdminProduct[] }>("/products", {
        params: { pageSize: 200 },
      });
      return unwrapList(response.data);
    }
  },

  async searchProductsAdmin(q: string, includeHidden = true, limit = 80) {
    const response = await apiClient.get<AdminProductSearchResult>("/admin/products/search", {
      params: { q, includeHidden, limit },
    });
    return response.data;
  },

  async getProductSearchLogs(limit = 80) {
    const response = await apiClient.get<AdminProductSearchLog[]>("/admin/products/search-logs", {
      params: { limit },
    });
    return response.data;
  },

  async createProduct(payload: ProductPayload) {
    const response = await apiClient.post<AdminProduct>("/admin/products", payload);
    return response.data;
  },

  async updateProduct(id: string, payload: ProductPayload) {
    try {
      const response = await apiClient.put<AdminProduct>(`/admin/products/${id}`, payload);
      return response.data;
    } catch (error: any) {
      console.error("Update product failed:", {
        status: error?.response?.status,
        statusText: error?.response?.statusText,
        data: error?.response?.data,
        payload,
      });
      throw error;
    }
  },

  async quickEditProduct(id: string, payload: ProductQuickEditPayload) {
    const response = await apiClient.patch<AdminProduct>(`/admin/products/${id}/quick-edit`, payload);
    return response.data;
  },

  async deleteProduct(id: string) {
    await apiClient.delete(`/admin/products/${id}`);
  },

  async bulkUpdateProducts(payload: ProductBulkUpdatePayload) {
    const response = await apiClient.post<{ requested: number; updated: number; notFound: number }>("/admin/products/bulk-update", payload);
    return response.data;
  },

  async getProductQualityReport() {
    const response = await apiClient.get<ProductQualityReport>("/admin/products/quality-report");
    return response.data;
  },

  async suggestProductCategory(payload: { name: string; specs?: string; description?: string }) {
    const response = await apiClient.post<ProductCategorySuggestion>("/admin/products/suggest-category", payload);
    return response.data;
  },

  async normalizeProductCodes(productIds: string[]) {
    const response = await apiClient.post<ProductCodeSuggestion[]>("/admin/products/normalize-codes", { productIds });
    return response.data;
  },

  async normalizeProductData(payload: { productIds?: string[]; dryRun?: boolean; applySuggestedCategory?: boolean }) {
    const response = await apiClient.post<ProductDataNormalizeResult>("/admin/products/normalize-data", payload);
    return response.data;
  },

  async backupData(includeOrders = false) {
    const response = await apiClient.get<Blob>("/admin/data/backup", {
      responseType: "blob",
      params: { includeOrders },
    });
    return response.data;
  },

  async restoreDataBackup(file: File, dryRun = true) {
    const formData = new FormData();
    formData.append("file", file);
    const response = await apiClient.post<DataRestoreResult>("/admin/data/restore", formData, {
      params: { dryRun },
    });
    return response.data;
  },

  async exportProductsExcel(ids?: string[], columns?: string[]) {
    const response = await apiClient.get<Blob>("/admin/products/export.xlsx", {
      responseType: "blob",
      params: {
        ...(ids?.length ? { ids } : {}),
        ...(columns?.length ? { columns } : {}),
      },
      paramsSerializer: { indexes: null },
    });
    return response.data;
  },

  async downloadProductsExcelTemplate(type = "full") {
    const response = await apiClient.get<Blob>("/admin/products/template-v2.xlsx", {
      responseType: "blob",
      params: { type },
    });
    return response.data;
  },

  async importProductsExcel(file: File, dryRun = true, mode = "upsert", batchId?: string) {
    const formData = new FormData();
    formData.append("file", file);
    const response = await apiClient.post<ProductExcelImportResult>("/admin/products/import-excel-v2", formData, {
      params: { dryRun, mode, ...(batchId ? { batchId } : {}) },
    });
    return response.data;
  },

  async getProductImportHistory(take = 20) {
    const response = await apiClient.get<ProductExcelImportBatch[]>("/admin/products/import-history", {
      params: { take },
    });
    return response.data;
  },

  async rollbackProductImportBatch(batchId: string) {
    const response = await apiClient.post<ProductExcelImportRollbackResult>(`/admin/products/import-history/${batchId}/rollback`);
    return response.data;
  },

  async importProductFromUrl(url: string) {
    const response = await apiClient.post<ProductImportPreview>("/admin/products/import-from-url", { url });
    return response.data;
  },

  async applyProductDiscount(payload: {
    scope: MarketingDiscountScope;
    percent: number;
    campaignId?: string;
    campaignName?: string;
    description?: string;
    landingPageUrl?: string;
    voucherCode?: string;
    startDate?: string;
    endDate?: string;
    isFlashSale?: boolean;
    minQuantity?: number;
    vipOnly?: boolean;
    createCampaign?: boolean;
    reason?: string;
    categoryIds?: string[];
    brandIds?: string[];
    productIds?: string[];
    variantIds?: string[];
    badge?: string;
  }) {
    const response = await apiClient.post<{ productCount: number; variantCount: number; campaignId?: string | null }>("/admin/products/discounts/apply", payload);
    return response.data;
  },

  async getMarketingCampaigns() {
    const response = await apiClient.get<AdminMarketingCampaign[]>("/admin/marketing/campaigns");
    return response.data;
  },

  async createMarketingCampaign(payload: MarketingCampaignPayload) {
    const response = await apiClient.post<AdminMarketingCampaign>("/admin/marketing/campaigns", payload);
    return response.data;
  },

  async updateMarketingCampaign(id: string, payload: MarketingCampaignPayload) {
    const response = await apiClient.put<AdminMarketingCampaign>(`/admin/marketing/campaigns/${id}`, payload);
    return response.data;
  },

  async deleteMarketingCampaign(id: string) {
    await apiClient.delete(`/admin/marketing/campaigns/${id}`);
  },

  async getPriceChangeHistory() {
    const response = await apiClient.get<AdminPriceChangeHistory[]>("/admin/marketing/price-history");
    return response.data;
  },

  async rollbackPriceChange(id: string) {
    const response = await apiClient.post<AdminPriceChangeHistory>(`/admin/marketing/price-history/${id}/rollback`);
    return response.data;
  },

  async rollbackMarketingCampaign(id: string) {
    const response = await apiClient.post<{ rolledBackCount: number }>(`/admin/marketing/campaigns/${id}/rollback`);
    return response.data;
  },

  async sendMarketingCampaignEmail(id: string, payload: MarketingCampaignEmailPayload) {
    const response = await apiClient.post<MarketingCampaignEmailResult>(`/admin/marketing/campaigns/${id}/email`, payload);
    return response.data;
  },

  async getBanners() {
    const response = await apiClient.get<AdminBanner[]>("/admin/banners");
    return response.data;
  },

  async getHomepageSections() {
    const response = await apiClient.get<HomepageSection[]>("/admin/homepage-sections");
    return response.data;
  },

  async createHomepageSection(payload: Omit<HomepageSection, "id">) {
    const response = await apiClient.post<HomepageSection>("/admin/homepage-sections", payload);
    return response.data;
  },

  async updateHomepageSection(id: string, payload: Omit<HomepageSection, "id">) {
    const response = await apiClient.put<HomepageSection>(`/admin/homepage-sections/${id}`, payload);
    return response.data;
  },

  async deleteHomepageSection(id: string) {
    await apiClient.delete(`/admin/homepage-sections/${id}`);
  },

  async createBanner(payload: Omit<AdminBanner, "id">) {
    const response = await apiClient.post<AdminBanner>("/admin/banners", payload);
    return response.data;
  },

  async updateBanner(id: string, payload: Omit<AdminBanner, "id">) {
    const response = await apiClient.put<AdminBanner>(`/admin/banners/${id}`, payload);
    return response.data;
  },

  async deleteBanner(id: string) {
    await apiClient.delete(`/admin/banners/${id}`);
  },

  async getRoles() {
    const response = await apiClient.get<AdminRole[]>("/admin/access/roles");
    return response.data;
  },

  async getPermissions() {
    const response = await apiClient.get<AdminPermission[]>("/admin/access/permissions");
    return response.data;
  },

  async updateRolePermissions(roleId: string, permissionIds: string[]) {
    await apiClient.put(`/admin/access/roles/${roleId}/permissions`, { permissionIds });
  },

  async createRole(payload: { name: string; permissionIds: string[] }) {
    const response = await apiClient.post<AdminRole>("/admin/access/roles", payload);
    return response.data;
  },

  async updateRole(roleId: string, payload: { name: string; permissionIds: string[] }) {
    await apiClient.put(`/admin/access/roles/${roleId}`, payload);
  },

  async deleteRole(roleId: string) {
    await apiClient.delete(`/admin/access/roles/${roleId}`);
  },

  async getStaffUsers() {
    const response = await apiClient.get<AdminStaffUser[]>("/admin/access/users");
    return response.data;
  },

  async createStaffUser(payload: AdminStaffUserPayload) {
    const response = await apiClient.post<AdminStaffUser>("/admin/access/users", payload);
    return response.data;
  },

  async updateStaffUser(id: string, payload: AdminStaffUserPayload) {
    const response = await apiClient.put<AdminStaffUser>(`/admin/access/users/${id}`, payload);
    return response.data;
  },

  async updateStaffUserStatus(id: string, isActive: boolean) {
    await apiClient.patch(`/admin/access/users/${id}/status`, isActive);
  },

  async resetStaffPassword(id: string, password: string) {
    await apiClient.post(`/admin/access/users/${id}/password`, { password });
  },

  async upload(folder: "products" | "brands" | "banners" | "news" | "chat", file: File) {
    const formData = new FormData();
    formData.append("file", file);
    const response = await apiClient.post<{ url: string }>(`/admin/uploads/${folder}`, formData);
    return response.data.url;
  },

  async getOrders() {
    const response = await apiClient.get<{ data: AdminOrder[] }>("/admin/orders", {
      params: { pageSize: 100 },
    });
    return response.data.data;
  },

  async getOrder(id: string) {
    try {
      const response = await apiClient.get<AdminOrder | { data: AdminOrder }>(`/admin/orders/${id}`);
      return typeof response.data === "object" && "data" in response.data ? response.data.data : response.data;
    } catch (error) {
      const orders = await this.getOrders();
      const order = orders.find((item) => item.id === id);
      if (!order) throw error;
      return order;
    }
  },

  async updateOrderStatus(id: string, status: string) {
    const response = await apiClient.put<AdminOrder | { data: AdminOrder }>(`/admin/orders/${id}/status`, { status });
    return typeof response.data === 'object' && 'data' in response.data ? response.data.data : response.data;
  },

  async updateOrderPaymentStatus(id: string, paymentStatus: string) {
    const response = await apiClient.put<AdminOrder | { data: AdminOrder }>(`/admin/orders/${id}/payment-status`, { paymentStatus });
    return typeof response.data === 'object' && 'data' in response.data ? response.data.data : response.data;
  },

  async deleteOrder(id: string) {
    const response = await apiClient.delete(`/admin/orders/${id}`);
    return response.data;
  },

  async getQuotations(params?: { status?: string }) {
    const response = await apiClient.get<AdminQuotation[]>("/admin/quotations", { params });
    return response.data;
  },

  async createQuotation(payload: AdminQuotationPayload) {
    const response = await apiClient.post<AdminQuotation>("/admin/quotations", payload);
    return response.data;
  },

  async updateQuotation(id: string, payload: AdminQuotationPayload) {
    const response = await apiClient.put<AdminQuotation>(`/admin/quotations/${id}`, payload);
    return response.data;
  },

  async sendQuotation(id: string) {
    const response = await apiClient.post<AdminQuotation>(`/admin/quotations/${id}/send`);
    return response.data;
  },

  async approveQuotation(id: string) {
    const response = await apiClient.post<AdminQuotation>(`/admin/quotations/${id}/approve`);
    return response.data;
  },

  async convertQuotationToOrder(id: string) {
    const response = await apiClient.post<{ orderId: string; orderCode: string }>(`/admin/quotations/${id}/convert-order`);
    return response.data;
  },

  async getCustomers() {
    const response = await apiClient.get<AdminCustomer[]>("/admin/customers");
    return response.data;
  },

  async getCustomerCrmRecords() {
    const response = await apiClient.get<AdminCustomerCrmRecord[]>("/admin/customers/crm");
    return response.data;
  },

  async saveCustomerCrmRecord(payload: AdminCustomerCrmPayload) {
    const response = await apiClient.put<AdminCustomerCrmRecord>("/admin/customers/crm", payload);
    return response.data;
  },

  async addCustomerCrmActivity(profileId: string, payload: { type: string; title: string; description: string; dueAt?: string | null }) {
    const response = await apiClient.post<AdminCrmActivity>(`/admin/customers/crm/${profileId}/activities`, payload);
    return response.data;
  },

  async completeCustomerCrmActivity(activityId: string) {
    await apiClient.patch(`/admin/customers/crm/activities/${activityId}/complete`);
  },

  async getChatConversations(params?: { status?: string; search?: string }) {
    const response = await apiClient.get<AdminChatConversationSummary[]>("/admin/chats", {
      params,
    });
    return response.data;
  },

  async getChatConversation(id: string) {
    const response = await apiClient.get<AdminChatConversation>(`/admin/chats/${id}`);
    return response.data;
  },

  async sendChatMessage(id: string, body: string, attachment?: ChatAttachmentPayload) {
    const response = await apiClient.post<AdminChatConversation>(`/admin/chats/${id}/messages`, {
      body,
      ...attachment,
    });
    return response.data;
  },

  async updateChatConversation(id: string, payload: UpdateAdminChatPayload) {
    const response = await apiClient.put<AdminChatConversation>(`/admin/chats/${id}`, payload);
    return response.data;
  },

  async getChatProductSuggestions(q: string, limit = 8) {
    const response = await apiClient.get<AdminChatProductSuggestion[]>("/admin/chats/product-suggestions", {
      params: { q, limit },
    });
    return response.data;
  },

  async getVouchers() {
    try {
      const response = await apiClient.get<AdminVoucher[]>("/Voucher/admin");
      return response.data;
    } catch (error) {
      const response = await apiClient.get<AdminVoucher[]>("/Voucher");
      return response.data;
    }
  },

  async createVoucher(payload: VoucherPayload) {
    const response = await apiClient.post<AdminVoucher>("/Voucher", payload);
    return response.data;
  },

  async updateVoucher(id: string, payload: VoucherPayload) {
    const response = await apiClient.put<AdminVoucher>(`/Voucher/${id}`, payload);
    return response.data;
  },

  async deleteVoucher(id: string) {
    await apiClient.delete(`/Voucher/${id}`);
  },

  async getNewsArticles() {
    const response = await apiClient.get<AdminNewsArticle[]>("/admin/news");
    return response.data;
  },

  async createNewsArticle(payload: NewsArticlePayload) {
    const response = await apiClient.post<AdminNewsArticle>("/admin/news", payload);
    return response.data;
  },

  async updateNewsArticle(id: string, payload: NewsArticlePayload) {
    const response = await apiClient.put<AdminNewsArticle>(`/admin/news/${id}`, payload);
    return response.data;
  },

  async deleteNewsArticle(id: string) {
    await apiClient.delete(`/admin/news/${id}`);
  },

  async getAnalyticsOverview(days = 30) {
    const response = await apiClient.get<AnalyticsOverview>("/admin/analytics/overview", {
      params: { days },
    });
    return response.data;
  },

  async getAuditLogs(params?: {
    page?: number;
    pageSize?: number;
    q?: string;
    action?: string;
    entityName?: string;
    userId?: string;
    from?: string;
    to?: string;
  }) {
    const response = await apiClient.get<AdminAuditLogResponse>("/admin/audit-logs", { params });
    return response.data;
  },

  async getAuditLog(id: string) {
    const response = await apiClient.get<AdminAuditLog>(`/admin/audit-logs/${id}`);
    return response.data;
  },

  async getEmailDiagnostics() {
    const response = await apiClient.get<SmtpDiagnostics>("/admin/email/diagnostics");
    return response.data;
  },

  async sendTestEmail(to: string) {
    const response = await apiClient.post<EmailSendResult>("/admin/email/test", { to });
    return response.data;
  },

  async previewManualEmail(payload: AdminManualEmailPayload) {
    try {
      const response = await apiClient.post<{ html: string } | { Html: string } | string>("/admin/email/preview", payload);
      if (typeof response.data === "string") return { html: response.data };
      const data = response.data as { html?: string; Html?: string };
      return { html: data.html || data.Html || buildAdminEmailPreviewFallback(payload) };
    } catch (error) {
      return { html: buildAdminEmailPreviewFallback(payload) };
    }
  },

  async sendManualEmail(payload: AdminManualEmailPayload) {
    const response = await apiClient.post<AdminEmailSendResult>("/admin/email/send", payload);
    return response.data;
  },

  async getNewsletterSubscribers(params?: { status?: string; q?: string }) {
    const response = await apiClient.get<NewsletterSubscriber[]>("/admin/email/subscribers", { params });
    return response.data;
  },

  async saveNewsletterSubscriber(payload: NewsletterSubscriberPayload) {
    const response = await apiClient.post<NewsletterSubscriber>("/admin/email/subscribers", payload);
    return response.data;
  },

  async updateNewsletterSubscriberStatus(id: string, status: string) {
    const response = await apiClient.patch<NewsletterSubscriber>(`/admin/email/subscribers/${id}/status`, { status });
    return response.data;
  },

  async deleteNewsletterSubscriber(id: string) {
    await apiClient.delete(`/admin/email/subscribers/${id}`);
  },

  async getEmailMarketingOverview() {
    const response = await apiClient.get<EmailMarketingOverview>("/admin/email/overview");
    return response.data;
  },

  async getEmailTemplates() {
    const response = await apiClient.get<EmailTemplate[]>("/admin/email/templates");
    return response.data;
  },

  async saveEmailTemplate(payload: EmailTemplatePayload) {
    const response = await apiClient.post<EmailTemplate>("/admin/email/templates", payload);
    return response.data;
  },

  async deleteEmailTemplate(id: string) {
    await apiClient.delete(`/admin/email/templates/${id}`);
  },

  async getEmailCampaigns() {
    const response = await apiClient.get<EmailCampaign[]>("/admin/email/campaigns");
    return response.data;
  },

  async saveEmailCampaign(payload: EmailCampaignPayload) {
    const response = await apiClient.post<EmailCampaign>("/admin/email/campaigns", payload);
    return response.data;
  },

  async deleteEmailCampaign(id: string) {
    await apiClient.delete(`/admin/email/campaigns/${id}`);
  },

  async enqueueEmailCampaign(id: string) {
    const response = await apiClient.post<EmailCampaign>(`/admin/email/campaigns/${id}/enqueue`);
    return response.data;
  },

  async getEmailQueue(params?: { status?: string }) {
    const response = await apiClient.get<EmailQueueItem[]>("/admin/email/queue", { params });
    return response.data;
  },

  async processEmailQueue(limit = 25) {
    const response = await apiClient.post<{ sent: number; failed: number; processed: number }>("/admin/email/queue/process", null, {
      params: { limit },
    });
    return response.data;
  },

  async sendEmailQueueItem(id: string) {
    const response = await apiClient.post<EmailQueueItem>(`/admin/email/queue/${id}/send-now`);
    return response.data;
  },

  async getEmailAutomations() {
    const response = await apiClient.get<EmailAutomationWorkflow[]>("/admin/email/automations");
    return response.data;
  },

  async saveEmailAutomation(payload: EmailAutomationWorkflowPayload) {
    const response = await apiClient.post<EmailAutomationWorkflow>("/admin/email/automations", payload);
    return response.data;
  },

  async deleteEmailAutomation(id: string) {
    await apiClient.delete(`/admin/email/automations/${id}`);
  },

  async getEmailTracking(params?: { campaignId?: string }) {
    const response = await apiClient.get<EmailTrackingEvent[]>("/admin/email/tracking", { params });
    return response.data;
  },
};

function buildAdminEmailPreviewFallback(payload: AdminManualEmailPayload) {
  const tags: Record<string, string> = {
    customer_email: "khach@example.com",
    company_name: "Huy Phát Electronics",
    hotline: "0866 616 878",
    website_url: "https://huyphatelectronics.com",
    logo_url: "/images/hp-electronics-logo-transparent.png",
    today: new Intl.DateTimeFormat("vi-VN").format(new Date()),
    unsubscribe_url: "#",
    ...(payload.mergeTags || {}),
  };

  const applyTags = (value: string) =>
    Object.entries(tags).reduce((text, [key, tagValue]) => text.replace(new RegExp(`{{${escapeRegExp(key)}}}`, "g"), tagValue), value || "");

  const body = payload.htmlBody?.trim()
    ? applyTags(payload.htmlBody)
    : `<p>${escapeHtml(applyTags(payload.plainTextBody || "")).replace(/\n/g, "<br />")}</p>`;

  const previewText = payload.previewText?.trim()
    ? `<p style="margin:0 0 16px;color:#64748b;font-size:14px;line-height:22px;font-weight:600;">${escapeHtml(applyTags(payload.previewText))}</p>`
    : "";

  const unsubscribe = payload.includeUnsubscribeLink
    ? `<div style="border-top:1px solid #e2e8f0;margin-top:22px;padding-top:14px;color:#64748b;font-size:12px;line-height:20px;">Bạn nhận email này vì đã đăng ký nhận báo giá/khuyến mãi từ Huy Phát Electronics. <a href="${escapeHtml(tags.unsubscribe_url)}" style="color:#365fcf;font-weight:700;">Hủy đăng ký</a></div>`
    : "";

  return `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(applyTags(payload.subject || "Email preview"))}</title>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&subset=vietnamese&display=swap');
      body, table, td, p, a, h1, h2, h3 { font-family: 'Montserrat','Segoe UI',Arial,sans-serif !important; }
    </style>
  </head>
  <body style="margin:0;background:#f1f5f9;font-family:'Montserrat','Segoe UI',Arial,sans-serif;color:#334155;font-weight:500;">
    <div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(applyTags(payload.previewText || ""))}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f9;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:680px;background:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #e2e8f0;">
            <tr>
              <td style="padding:24px 28px;background:#4169e1;color:#ffffff;">
                <div style="font-size:22px;font-weight:700;">Huy Phát Electronics</div>
                <div style="margin-top:6px;font-size:13px;font-weight:600;opacity:.86;">${escapeHtml(applyTags(payload.subject || "Email preview"))}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;color:#334155;font-size:15px;line-height:25px;">
                ${previewText}
                ${body}
                ${unsubscribe}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function flattenCategories(categories: AdminCategory[], level = 0): AdminCategory[] {
  return categories.flatMap((category) => {
    const item = {
      ...category,
      name: category.name,
    };

    return [item, ...flattenCategories(category.children ?? [], level + 1)];
  });
}

function unwrapList<T>(payload: T[] | { data: T[] }) {
  return Array.isArray(payload) ? payload : payload.data || [];
}
