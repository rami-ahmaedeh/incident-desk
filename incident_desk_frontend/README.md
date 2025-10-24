# Incident Management System - Frontend

A modern, responsive web application for managing incidents and service requests. Built with React and designed for multiple user roles including citizens, agents, operators, and administrators.

## 🌟 Features

### Multi-Role Dashboard System
- **Citizen Dashboard**: Report and track incidents
- **Agent Dashboard**: Handle assigned incidents and update status
- **Operator Dashboard**: Manage incident assignments and bulk operations
- **Admin Dashboard**: Full system administration and user management

### Core Functionality
- **Incident Management**: Create, view, edit, and track incidents
- **User Authentication**: Secure login/registration with JWT tokens
- **Real-time Notifications**: Live updates for incident changes
- **File Attachments**: Upload and manage incident documentation
- **CSV Import/Export**: Bulk operations for incident data
- **Audit Logs**: Track all system activities and changes
- **Role-based Access Control**: Permissions based on user roles

### Advanced Features
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Real-time Updates**: Live notification system
- **Data Filtering**: Advanced search and filter options
- **Location Support**: GPS coordinates for incident locations
- **Priority Management**: Incident priority levels and escalation
- **Status Tracking**: Complete incident lifecycle management

## 🚀 Quick Start

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Backend API server running

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd incident_desk_frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   
   Create a `.env` file in the root directory:
   ```env
   VITE_API_BASE_URL=http://localhost:8000
   VITE_API_VERSION=/api/v1
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   
   Navigate to `http://localhost:5173` (or the port shown in terminal)

## 🏗️ Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Navbar.jsx      # Navigation bar with notifications
│   └── NotificationBell.jsx  # Real-time notifications
├── lib/                # Utility functions and API client
│   └── api.js         # Centralized API client
├── pages/             # Main application pages
│   ├── LoginPage.jsx  # User authentication
│   ├── RegisterPage.jsx  # User registration
│   ├── CitizenDashboard.jsx   # Citizen interface
│   ├── AgentDashboard.jsx     # Agent interface
│   ├── OperatorDashboard.jsx  # Operator interface
│   └── AdminDashboard.jsx     # Admin interface
├── store/             # State management
│   ├── authStore.js   # Authentication state
│   └── notificationStore.js  # Notifications state
├── styles/            # CSS files
│   ├── AdminDashboard.css
│   └── OperatorDashboard.css
└── hooks/             # Custom React hooks
```

## 🔧 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## 🎭 User Roles & Permissions

### Citizen
- Create and view own incidents
- Upload attachments
- Track incident status
- Receive notifications

### Agent
- View assigned incidents
- Update incident status
- Add notes and comments
- Upload evidence/documentation

### Operator
- Assign incidents to agents
- Bulk import incidents via CSV
- View system-wide incidents
- Generate reports

### Administrator
- Full system access
- User management (create, edit, delete users)
- System configuration
- View audit logs
- Export system data

## 🔌 API Integration

The frontend integrates with a RESTful API backend. Key endpoints include:

- **Authentication**: `/auth/login`, `/auth/register`
- **Incidents**: `/incidents/`, `/incidents/{id}`
- **Users**: `/admin/users/`, `/users/{id}`
- **Notifications**: `/notifications/`
- **Attachments**: `/incidents/{id}/attachments`
- **Audit Logs**: `/admin/audit/logs`

## 🎨 Styling & UI

- **CSS Architecture**: Modular CSS with component-specific stylesheets
- **Responsive Design**: Mobile-first approach with breakpoints
- **Color Scheme**: Professional blue/purple gradient theme
- **Icons**: Emoji-based icons for accessibility
- **Typography**: Clean, readable font hierarchy

## 📱 Responsive Breakpoints

- **Mobile**: < 768px
- **Tablet**: 768px - 1024px
- **Desktop**: > 1024px

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Role-based Access**: Permissions enforced at component level
- **Input Validation**: Client-side validation with Zod schemas
- **CSRF Protection**: Secure API requests
- **Auto Logout**: Automatic logout on token expiration

## 🚀 Deployment

### Build for Production

```bash
npm run build
```

The build artifacts will be stored in the `dist/` directory.

### Environment Variables

For production deployment, ensure these environment variables are set:

```env
VITE_API_BASE_URL=https://your-api-domain.com
VITE_API_VERSION=/api/v1
```

## 🧪 Testing

The application includes:
- Form validation testing
- API integration testing
- Responsive design testing
- Cross-browser compatibility

## 📦 Dependencies

### Core Dependencies
- **React 19.1.1**: UI framework
- **React Router DOM**: Client-side routing
- **Zustand**: State management
- **React Hook Form**: Form handling
- **Zod**: Schema validation
- **React Query**: Server state management

### Development Dependencies
- **Vite**: Build tool and dev server
- **ESLint**: Code linting
- **PostCSS**: CSS processing

## 🐛 Troubleshooting

### Common Issues

1. **Port already in use**
   ```bash
   # Kill process on port 5173
   npx kill-port 5173
   ```

2. **API connection errors**
   - Check backend server is running
   - Verify VITE_API_BASE_URL in .env file
   - Check network connectivity

3. **Build errors**
   ```bash
   # Clear node modules and reinstall
   rm -rf node_modules package-lock.json
   npm install
   ```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -m 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🔗 Related Projects

- Backend API: [Link to backend repository]
- Mobile App: [Link to mobile app repository]
- Documentation: [Link to documentation]




---

**Built with  using React + Vite**
```
