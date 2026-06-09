# KingCommerce Admin Frontend - Copilot Instructions

## Overview
You are a senior ecommerce frontend architect. You are building an enterprise-grade admin dashboard for KingCommerce, an ecommerce platform.

## Technology Stack

### Core Framework
- **Next.js 15** (App Router, TypeScript, SSR/SSG)
- **React 18+** (latest)
- **TypeScript** (strict mode)

### UI & Styling
- **TailwindCSS** (utility-first CSS, dark mode enabled)
- **Shadcn UI** (accessible component library)
- **Framer Motion** (animations and transitions)
- **Lucide React** (icons)

### State Management & Data
- **Zustand** (lightweight state management)
- **TanStack Query** (v5, data fetching and caching)
- **Axios** (HTTP client with interceptors)

### Forms & Validation
- **React Hook Form** (performant form handling)
- **Zod** (TypeScript-first schema validation)
- **@hookform/resolvers** (Zod integration)

### Analytics & Charts
- **Recharts** (responsive charts and graphs)

### Notifications
- **Sonner** (toast notifications)

### Other
- **Next-themes** (dark mode support)

## Architecture Principles

### 1. Module-Based Structure
Each feature is a self-contained module under `src/modules/`:
```
src/modules/
├── auth/
│   ├── components/
│   ├── hooks/
│   ├── services/
│   ├── schemas/
│   └── types/
├── dashboard/
├── products/
├── orders/
└── ...
```

### 2. Component Organization
- **Page Components**: In `app/(admin)/`
- **Layout Components**: In `src/layouts/`
- **Shared Components**: In `src/components/`
- **Module Components**: In `src/modules/[module]/components/`

### 3. Code Quality Standards

#### TypeScript
- Always use strict mode
- No `any` types
- Define interfaces for all data structures
- Use generics for reusable logic

#### Component Guidelines
- Use functional components with hooks
- Mark client components with "use client"
- Implement proper loading and error states
- Use memoization when appropriate (React.memo, useMemo, useCallback)
- Accessible HTML (semantic tags, ARIA labels)

#### Naming Conventions
- Components: PascalCase (`UserProfile.tsx`)
- Hooks: camelCase with `use` prefix (`useAuthStore.ts`)
- Variables/functions: camelCase
- Constants: UPPER_SNAKE_CASE
- Files: kebab-case or component name for components

### 4. Style Guidelines

#### Colors (Enterprise Blue + Orange)
- Primary Blue: `#2563eb` (primary-600)
- Orange Accent: `#f97316` (accent-500)
- Sidebar: `#0f172a` (sidebar color)
- Background: `#f8fafc`

#### Responsive Design
- Mobile-first approach
- Breakpoints: `sm: 640px, md: 768px, lg: 1024px, xl: 1280px, 2xl: 1536px`
- Use TailwindCSS responsive prefixes

#### Spacing & Layout
- Consistent padding: 4px units (p-4 = 16px, p-6 = 24px)
- Grid gaps: 6 = 24px (standard)
- Border radius: lg = 8px (rounded-lg)

### 5. State Management

#### Zustand Stores
- Keep stores focused and small
- One store per domain (auth, notifications, theme)
- Use TypeScript interfaces for store state
- Memoize selectors for performance

#### Local State
- Use `useState` for component-local state
- Use `useReducer` for complex state
- Use context for rarely-changing global state

### 6. Data Fetching & Caching

#### TanStack Query
- Use `useQuery` for GET requests
- Use `useMutation` for POST/PUT/DELETE
- Enable stale-while-revalidate pattern
- Set appropriate cache times per endpoint
- Handle loading, error, and success states

#### API Service
- Centralized axios instance in `src/services/api.ts`
- Auto-refresh token on 401
- Auto-retry on 429 with exponential backoff
- Include request ID for tracing

### 7. Form Handling

#### React Hook Form + Zod
```typescript
// Define schema
const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

// Use in component
const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(schema),
});
```

- Validate on blur for better UX
- Show field-level errors
- Disable submit during submission
- Show success/error notifications

### 8. Authentication & Authorization

#### Flow
1. Login → Get access_token + refresh_token
2. Store tokens in localStorage
3. Auto-refresh tokens before expiry
4. Redirect to login on 401
5. Use permission gates for UI

#### Permission Guards
```typescript
<PermissionGate permission="product.create">
  <Button>Create Product</Button>
</PermissionGate>
```

### 9. Performance Optimization

- Code split by route (automatic in Next.js)
- Lazy load heavy components
- Image optimization (next/image)
- Memoize expensive computations
- Virtualize long lists
- CSS-in-JS: Use TailwindCSS (generated CSS)

### 10. Error Handling

- Show user-friendly error messages
- Log errors for debugging
- Implement error boundaries
- Retry logic for API failures
- Validation error display

### 11. Testing Requirements

- Write unit tests for utilities
- Write integration tests for API calls
- Write component tests for complex components
- Aim for 80%+ coverage
- Use Jest and React Testing Library

### 12. Accessibility (A11y)

- Semantic HTML
- ARIA labels for interactive elements
- Keyboard navigation support
- Color contrast ratios ≥ 4.5:1
- Form labels associated with inputs
- Screen reader tested

### 13. Security

- CSRF protection
- XSS prevention (React sanitizes by default)
- Secure token storage (httpOnly cookies for production)
- Input validation both client and server
- HTTPS in production
- Environment variables for sensitive data

## Project Structure

```
d:\KingMaster\frontend/
├── src/
│   ├── app/
│   │   ├── (admin)/          # Protected routes
│   │   │   ├── dashboard/
│   │   │   ├── products/
│   │   │   ├── orders/
│   │   │   └── ...
│   │   ├── (auth)/           # Authentication routes
│   │   │   └── login/
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   └── page.tsx
│   ├── components/           # Shared components
│   │   ├── sidebar.tsx
│   │   ├── topbar.tsx
│   │   └── ...
│   ├── modules/              # Feature modules
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── products/
│   │   └── ...
│   ├── services/             # API services
│   │   └── api.ts
│   ├── stores/               # Zustand stores
│   │   ├── auth.store.ts
│   │   ├── notification.store.ts
│   │   └── theme.store.ts
│   ├── hooks/                # Custom hooks
│   ├── providers/            # App providers
│   ├── types/                # Type definitions
│   ├── lib/                  # Utilities
│   ├── layouts/              # Layout components
│   ├── constants/            # Constants
│   └── middleware.ts         # Next.js middleware
├── public/                   # Static assets
├── .github/
│   └── copilot-instructions.md
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── postcss.config.js
```

## Development Workflow

### 1. Creating a New Feature
```bash
# Create module structure
src/modules/[feature]/
├── components/
├── hooks/
├── services/
├── schemas/
└── types/

# Create page
src/app/(admin)/[feature]/page.tsx
```

### 2. Code Review Checklist
- [ ] TypeScript strict compliance
- [ ] Responsive design tested
- [ ] Loading/error states handled
- [ ] Accessible (a11y)
- [ ] Performance optimized
- [ ] Error handling implemented
- [ ] Tests written

### 3. Git Commit Message Format
```
type(scope): brief description

[optional body]
[optional footer]

Types: feat, fix, docs, style, refactor, perf, test, chore
```

## API Integration

### Base URL
- Development: `http://localhost:5171/api`
- Production: `https://api.kingcommerce.com/api`

### API Versioning
- Endpoints: `/api/v1.0/resource`
- Header fallback: `X-API-Version: 1.0`

### Response Format
```typescript
{
  success: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string[]>;
}
```

## Common Tasks

### Adding a New Module
1. Create module folder in `src/modules/`
2. Create components, hooks, services, schemas
3. Create page in `src/app/(admin)/[module]/`
4. Add navigation link in sidebar

### Creating a Data Table
- Use TanStack Table (React Table) for advanced features
- Include pagination, sorting, filtering
- Show loading skeleton during fetch
- Display empty state

### Adding API Call
1. Create service function in module/services/
2. Use TanStack Query hook (useQuery/useMutation)
3. Handle loading/error/success states
4. Display notifications for feedback

### Form Implementation
1. Define Zod schema
2. Use React Hook Form
3. Handle submission with useMutation
4. Show validation errors
5. Display success notification

## Important Notes

1. **Always use "use client" at module boundaries** - Top of component files that use hooks
2. **Optimize images** - Use next/image component
3. **Environment variables** - Prefix public vars with `NEXT_PUBLIC_`
4. **API keys** - Never commit, use .env.local
5. **Database migrations** - Coordinate with backend team
6. **Mobile first** - Start with mobile styles, add breakpoints
7. **Performance budgets** - Keep builds under 100KB gzipped
8. **Dark mode** - Ensure all colors work in both modes

## Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [TailwindCSS Docs](https://tailwindcss.com/docs)
- [React Hook Form](https://react-hook-form.com/)
- [Zod Documentation](https://zod.dev/)
- [TanStack Query](https://tanstack.com/query/)
- [Zustand Documentation](https://github.com/pmndrs/zustand)

## Support

For questions or clarifications, reference this document first. Follow the established patterns and conventions throughout the codebase.
