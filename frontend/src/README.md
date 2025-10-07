# PDF to Knowledge Graph

A production-ready web application for extracting entities and relationships from PDF documents using OCR and NLP, following best practices from the Kotlin/Ktor starter template.

## Features

### ✅ Core Functionality
- **Web Application**: Modern React-based UI with form handling and data visualization
- **Data Collection**: PDF file upload with drag-and-drop support
- **Data Analysis**: Entity and relationship extraction from documents
- **Reporting Dashboard**: Analytics, metrics, and document history
- **REST API Integration**: Clean API layer for backend communication
- **Event-Driven Architecture**: Real-time updates via WebSocket and event bus

### ✅ Testing
- **Unit Tests**: Component and service-level tests with Vitest
- **Integration Tests**: End-to-end workflow testing
- **Mock Objects**: Complete mock API for development and testing
- **Test Coverage**: Coverage reports with V8

### ✅ Production Ready
- **Data Persistence**: PostgreSQL database schema defined
- **Monitoring & Instrumentation**: Metrics, logging, and error tracking
- **Continuous Integration**: GitHub Actions CI pipeline
- **Continuous Delivery**: Automated deployment to staging and production
- **Docker Support**: Multi-stage Dockerfile for containerized deployment
- **Health Checks**: Application and service health monitoring

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React/TypeScript)               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Workflow   │  │  Dashboard   │  │  Monitoring  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Event Bus (WebSocket)                   │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│              Backend API (Kotlin/Ktor)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Documents   │  │  Entities    │  │  Jobs        │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                        Services                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  MinerU OCR  │  │  NLP/LLM     │  │  PostgreSQL  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

## Getting Started

### Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0
- Docker (optional)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/pdf-knowledge-graph.git
cd pdf-knowledge-graph

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start development server
npm run dev
```

### Running Tests

```bash
# Run all tests
npm test

# Run unit tests with coverage
npm run test:unit

# Run integration tests
npm run test:integration

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

### Building for Production

```bash
# Build the application
npm run build

# Preview production build
npm run preview
```

### Docker Deployment

```bash
# Build Docker image
docker build -t pdf-knowledge-graph .

# Run container
docker run -p 3000:3000 pdf-knowledge-graph
```

## Project Structure

```
├── __tests__/              # Test files
│   ├── components/         # Component tests
│   ├── services/          # Service tests
│   └── integration/       # Integration tests
├── components/            # React components
│   ├── Dashboard.tsx      # Analytics dashboard
│   ├── FileUploader.tsx   # File upload component
│   ├── GraphVisualizer.tsx # Knowledge graph viewer
│   ├── MarkdownViewer.tsx # Markdown display
│   └── ui/               # Reusable UI components
├── services/             # Service layer
│   ├── api.ts           # API client
│   ├── mockApi.ts       # Mock implementation
│   ├── monitoring.ts    # Monitoring service
│   └── events.ts        # Event bus
├── .github/
│   └── workflows/       # CI/CD pipelines
│       ├── ci.yml       # Continuous Integration
│       └── cd.yml       # Continuous Delivery
├── App.tsx              # Main application
├── BACKEND.md           # Backend implementation guide
├── Dockerfile           # Container definition
└── package.json         # Dependencies and scripts
```

## Backend Integration

The application is designed to work with a Kotlin/Ktor backend. See [BACKEND.md](./BACKEND.md) for detailed implementation guide including:

- Database schema
- API endpoint specifications
- MinerU OCR integration
- Entity extraction with LLM
- WebSocket configuration
- Deployment instructions

### Backend Endpoints

```
POST   /api/documents/upload          # Upload PDF
GET    /api/documents/{id}/status     # Get processing status
GET    /api/documents/{id}/markdown   # Get OCR result
POST   /api/documents/{id}/extract    # Trigger extraction
GET    /api/documents/{id}/entities   # Get entities
GET    /api/documents/{id}/relationships # Get relationships
GET    /api/documents                 # List all documents
DELETE /api/documents/{id}            # Delete document
```

## Monitoring & Instrumentation

The application includes comprehensive monitoring:

### Metrics
- API response times
- Processing durations
- User actions
- Error rates

### Logging
- Structured logging with levels (info, warn, error, debug)
- Contextual information
- Error stack traces

### Error Tracking
- Automatic error capture
- Context preservation
- Integration ready for Sentry/Rollbar

### Health Checks
- Application status
- Service health
- Uptime monitoring

Access monitoring data programmatically:

```typescript
import { monitoring } from './services/monitoring';

// Get metrics
const metrics = monitoring.getMetrics('api.duration');
const stats = monitoring.getMetricStats('api.duration', 60000);

// Get logs
const logs = monitoring.getLogs('error');

// Health status
const health = monitoring.getHealthStatus();
```

## Event System

Real-time event collaboration:

```typescript
import { eventBus } from './services/events';

// Subscribe to events
eventBus.on('document.completed', (event) => {
  console.log('Document processed:', event.payload);
});

// Emit events
eventBus.emit('document.uploaded', { documentId: '123' });

// WebSocket integration
import { wsClient } from './services/events';
const isConnected = wsClient.isConnected();
```

## Configuration

### Environment Variables

```bash
# API Configuration
VITE_API_URL=http://localhost:8080/api
VITE_WS_URL=ws://localhost:8080/ws

# Monitoring
VITE_MONITORING_ENDPOINT=https://metrics.example.com
VITE_LOGGING_ENDPOINT=https://logs.example.com
VITE_ERROR_TRACKING_ENDPOINT=https://errors.example.com

# Feature Flags
VITE_USE_REAL_API=false
VITE_ENABLE_WEBSOCKETS=true
VITE_ENABLE_MONITORING=true
```

## CI/CD Pipeline

### Continuous Integration
- **Linting**: ESLint and TypeScript checks
- **Testing**: Unit and integration tests
- **Coverage**: Code coverage reports
- **Build**: Production build verification
- **Security**: npm audit and Trivy scanning

### Continuous Delivery
- **Staging**: Auto-deploy on main branch
- **Production**: Deploy on version tags
- **Docker**: Build and push container images
- **Notifications**: Slack integration

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Write tests for your changes
4. Ensure all tests pass (`npm test`)
5. Commit your changes (`git commit -m 'Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

### Code Quality Standards
- TypeScript strict mode
- ESLint compliance
- 80%+ test coverage
- Documentation for new features

## License

MIT License - see [LICENSE](LICENSE) file for details

## Acknowledgments

- Based on [Kotlin Ktor Starter](https://github.com/initialcapacity/kotlin-ktor-starter) best practices
- Uses [MinerU](https://github.com/opendatalab/MinerU) for OCR
- Built with React, TypeScript, and Tailwind CSS
- Graph visualization powered by ReactFlow
- Charts using Recharts

## Support

For issues, questions, or contributions, please open an issue on GitHub.
