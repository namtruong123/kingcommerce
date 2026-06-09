# KingCommerce Admin Frontend

Enterprise-grade ecommerce admin dashboard built with Next.js 15, TypeScript, TailwindCSS, and modern web technologies.

## 🎯 Vision

Build a world-class admin dashboard comparable to Shopify Admin, Vercel Dashboard, and Stripe Dashboard, with superior UX and performance.

## 🛠 Tech Stack

### Core
- **Next.js 15** - React framework with App Router, Server Components, and built-in optimization
- **React 18+** - UI library
- **TypeScript** - Type-safe development

### Styling & UI
- **TailwindCSS** - Utility-first CSS framework
- **Shadcn UI** - Accessible component library
- **Framer Motion** - Animations and transitions
- **Lucide React** - Beautiful icon set

### State & Data
- **Zustand** - Lightweight state management
- **TanStack Query** (React Query) - Data fetching, caching, and synchronization
- **Axios** - HTTP client with interceptors

### Forms & Validation
- **React Hook Form** - Performant form library
- **Zod** - TypeScript-first schema validation

### Analytics & Charts
- **Recharts** - Responsive charts and graphs

### Other
- **Next-themes** - Dark mode support
- **Sonner** - Toast notifications

## 📂 Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── (admin)/           # Protected admin routes
│   │   ├── dashboard/
│   │   ├── products/
│   │   ├── orders/
│   │   ├── customers/
│   │   ├── inventory/
│   │   ├── analytics/
│   │   ├── settings/
│   │   └── ...
│   ├── (auth)/            # Authentication routes
│   │   └── login/
│   ├── layout.tsx
│   ├── globals.css
│   └── page.tsx
├── components/            # Shared components
│   ├── sidebar.tsx
│   ├── topbar.tsx
│   └── ...
├── modules/               # Feature modules (self-contained)
│   ├── auth/
│   ├── dashboard/
│   ├── products/
│   ├── orders/
│   └── ...
├── services/              # API layer
│   └── api.ts
├── stores/                # Zustand state stores
│   ├── auth.store.ts
│   ├── notification.store.ts
│   └── theme.store.ts
├── hooks/                 # Custom React hooks
├── providers/             # App providers
├── types/                 # TypeScript types and interfaces
├── lib/                   # Utility functions
├── layouts/               # Layout components
├── constants/             # Application constants
└── middleware.ts          # Next.js middleware
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ (Node.js 20 LTS recommended)
- npm or yarn

### Installation

1. **Install dependencies**
```bash
npm install
```

2. **Set up environment variables**
```bash
# Create .env.local
cp .env.example .env.local

# Update with your values
NEXT_PUBLIC_API_URL=http://localhost:5171/api
```

3. **Run development server**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📝 Available Scripts

```bash
# Development
npm run dev              # Start dev server with hot reload

# Production
npm run build           # Build for production
npm run start           # Start production server

# Code Quality
npm run lint            # Run ESLint
npm run type-check      # Run TypeScript type checking
npm run format          # Format code with Prettier

# Testing
npm run test            # Run tests once
npm run test:watch      # Run tests in watch mode
```

## 🎨 Design System

### Colors
- **Primary Blue**: `#2563eb`
- **Orange Accent**: `#f97316`
- **Sidebar**: `#0f172a`
- **Background**: `#f8fafc`

### Typography
- **Font**: Inter (from system fonts)
- **Heading sizes**: 3xl, 2xl, xl, lg, base
- **Font weights**: normal (400), medium (500), semibold (600), bold (700)

### Spacing
- Base unit: 4px
- Standard padding: p-4 (16px), p-6 (24px)
- Standard gap: gap-6 (24px)

### Border Radius
- Standard: rounded-lg (8px)
- Small: rounded-md (6px)

## 🔐 Authentication

### Login Flow
1. User enters credentials on `/login`
2. API returns `access_token` and `refresh_token`
3. Tokens stored in localStorage
4. User redirected to `/dashboard`

### Token Refresh
- Automatic refresh on 401 response
- Exponential backoff for rate limiting
- Auto-logout on refresh failure

### Protected Routes
- Checked via Next.js middleware
- Redirects to login if not authenticated
- Client-side route guards available

## 🌓 Dark Mode

Theme management via `next-themes`:
```typescript
import { useTheme } from "next-themes";

const { theme, setTheme } = useTheme();
setTheme(theme === "dark" ? "light" : "dark");
```

## 📊 Features Implemented

### ✅ Core Infrastructure
- [x] Responsive Admin Layout (Sidebar + Topbar)
- [x] Authentication & Login Page
- [x] Route Protection with Middleware
- [x] State Management (Zustand)
- [x] API Client with Interceptors
- [x] Dark Mode Support
- [x] Notification System

### ✅ Dashboard Module
- [x] Revenue Widget
- [x] Orders Widget
- [x] Customers Widget
- [x] Products Widget
- [x] Sales Chart
- [x] Top Products
- [x] Recent Orders
- [x] Inventory Alerts

### ✅ Admin Modules (Scaffolded)
- [x] Products
- [x] Orders
- [x] Categories
- [x] Brands
- [x] Inventory
- [x] Vouchers
- [x] Customers
- [x] Analytics
- [x] Audit Logs
- [x] Notifications
- [x] Settings
- [x] Staff
- [x] Roles
- [x] Permissions

### 🔄 In Development
- [ ] Advanced Product Management (variants, attributes, images)
- [ ] Order Details & Timeline
- [ ] Customer Profiles & History
- [ ] Inventory Transactions
- [ ] Analytics Dashboard
- [ ] Promotional Campaigns
- [ ] Staff Management
- [ ] Role-Based Access Control

### 📋 Roadmap
- [ ] User activity logs
- [ ] System notifications
- [ ] Email templates
- [ ] API documentation
- [ ] Performance monitoring
- [ ] Advanced search
- [ ] Data export (CSV/Excel)
- [ ] Bulk operations
- [ ] Undo/Redo functionality
- [ ] Real-time updates (WebSocket)

## 🔗 API Integration

### Base URL
```
Development: http://localhost:5171/api
Production: https://api.kingcommerce.com/api
```

### API Versioning
- URL-based: `/api/v1.0/resource`
- Header fallback: `X-API-Version: 1.0`

### Example API Call
```typescript
import { useQuery, useMutation } from "@tanstack/react-query";
import apiClient from "@/services/api";

// GET request
const { data, isLoading, error } = useQuery({
  queryKey: ["products"],
  queryFn: async () => {
    const response = await apiClient.get("/products");
    return response.data;
  },
});

// POST request
const mutation = useMutation({
  mutationFn: async (newProduct) => {
    const response = await apiClient.post("/products", newProduct);
    return response.data;
  },
});
```

## 📚 Components

### Layout Components
- `Sidebar` - Navigation sidebar with collapsible menu
- `Topbar` - Header with user menu and notifications
- `AdminLayoutComponent` - Main layout wrapper

### Shared Components
- Widgets (Revenue, Orders, Customers, Products)
- Charts (Sales Chart using Recharts)
- Tables (Products, Orders, Inventory)
- Forms (Login, Create/Edit forms)

## 🎓 Patterns & Best Practices

### Component Structure
```typescript
"use client"; // Client component marker

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

interface ComponentProps {
  title: string;
  onAction?: () => void;
}

export function MyComponent({ title, onAction }: ComponentProps) {
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <div>
      <h1>{title}</h1>
      {/* Content */}
    </div>
  );
}
```

### API Service
```typescript
import apiClient from "@/services/api";

export const productService = {
  getAll: () => apiClient.get("/products"),
  getById: (id: string) => apiClient.get(`/products/${id}`),
  create: (data) => apiClient.post("/products", data),
  update: (id: string, data) => apiClient.put(`/products/${id}`, data),
  delete: (id: string) => apiClient.delete(`/products/${id}`),
};
```

### Zustand Store
```typescript
import { create } from "zustand";

interface Store {
  count: number;
  increment: () => void;
}

export const useStore = create<Store>((set) => ({
  count: 0,
  increment: () => set((state) => ({ count: state.count + 1 })),
}));
```

## 🧪 Testing

### Unit Tests
```typescript
import { render, screen } from "@testing-library/react";
import { MyComponent } from "./MyComponent";

describe("MyComponent", () => {
  it("renders title", () => {
    render(<MyComponent title="Test" />);
    expect(screen.getByText("Test")).toBeInTheDocument();
  });
});
```

## 🚢 Deployment

### Vercel (Recommended)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

### Docker
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY --from=builder /app/.next ./.next
EXPOSE 3000
CMD ["npm", "start"]
```

## 📖 Documentation

- [Next.js Docs](https://nextjs.org)
- [TailwindCSS Docs](https://tailwindcss.com)
- [React Hook Form](https://react-hook-form.com)
- [TanStack Query](https://tanstack.com/query)
- [Zustand](https://github.com/pmndrs/zustand)

## 🤝 Contributing

1. Create feature branch: `git checkout -b feature/amazing-feature`
2. Commit changes: `git commit -m 'Add amazing feature'`
3. Push to branch: `git push origin feature/amazing-feature`
4. Open Pull Request

## 📄 License

Proprietary - KingCommerce Admin Dashboard

## 📞 Support

For issues or questions:
1. Check `.github/copilot-instructions.md` for guidelines
2. Review existing code patterns
3. Check documentation links above
4. Contact development team

---

Built with ❤️ for KingCommerce
