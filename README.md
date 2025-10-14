# Factify - AI-Powered Deepfake Detection Platform

A full-stack web application for detecting deepfake images and videos using advanced AI models including MesoNet.

## 🌟 Features

- **🤖 AI-Powered Detection** - Uses MesoNet deep learning model for accurate deepfake detection
- **📸 Image Analysis** - Detect AI-generated or manipulated images
- **🎥 Video Analysis** - Analyze videos for deepfake content
- **🔗 URL Analysis** - Detect deepfakes from remote URLs (including YouTube)
- **📊 Activity Logging** - Track all your detection activities
- **👤 User Authentication** - Google OAuth integration
- **📝 Educational Blog** - Learn about deepfakes and detection techniques

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Python 3.8-3.11
- MongoDB
- Git

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/Factify_Frontend.git
cd Factify_Frontend
```

2. **Install Node.js dependencies**
```bash
npm run install:all
```

3. **Install Python dependencies for MesoNet**
```bash
pip install -r requirements.txt
```

4. **Set up MesoNet model**
   
   See [MESONET_SETUP.md](./MESONET_SETUP.md) for detailed instructions.

5. **Configure environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

6. **Start the development servers**
```bash
npm run dev
```

Visit `http://localhost:8080` to use the application.

## 📖 Documentation

- **[MESONET_SETUP.md](./MESONET_SETUP.md)** - Complete guide to setting up the MesoNet model
- **[QUICK_SETUP.md](./QUICK_SETUP.md)** - Quick Google OAuth setup
- **[GOOGLE_OAUTH_SETUP.md](./GOOGLE_OAUTH_SETUP.md)** - Detailed OAuth configuration
- **[AGENTS.md](./AGENTS.md)** - Technical architecture and development guide

## 🏗️ Tech Stack

### Frontend
- React 18 + TypeScript
- React Router 6
- TailwindCSS 3
- Radix UI + Lucide Icons
- Vite

### Backend
- Node.js + Express
- TypeScript
- MongoDB + Mongoose
- Multer (file uploads)
- Python integration for MesoNet

### AI/ML
- MesoNet (deepfake detection)
- TensorFlow 2.x
- OpenCV
- NumPy

## 🤖 MesoNet Integration

Factify uses MesoNet, a state-of-the-art deep learning model for deepfake detection. MesoNet analyzes mesoscopic properties of images to identify AI-generated or manipulated content.

**Key Features:**
- High accuracy (~95%+) on standard datasets
- Fast processing (< 2s per image on GPU)
- Supports both images and videos
- Configurable sensitivity

**Setup:** Follow the [MESONET_SETUP.md](./MESONET_SETUP.md) guide.

## 📁 Project Structure

```
Factify_Frontend/
├── frontend/              # React frontend application
│   ├── client/           # Source code
│   │   ├── pages/       # Page components
│   │   ├── components/  # Reusable components
│   │   └── ...
│   └── ...
├── backend/              # Express backend server
│   └── server/
│       ├── routes/      # API routes
│       ├── services/    # Business logic (deepfake detection)
│       ├── models/      # MongoDB models
│       ├── python/      # Python scripts (MesoNet)
│       └── ...
├── shared/              # Shared TypeScript types
├── requirements.txt     # Python dependencies
├── .env.example        # Environment variables template
└── MESONET_SETUP.md   # MesoNet setup guide
```

## 🔧 Configuration

### Environment Variables

Key configuration options in `.env`:

```env
# Deepfake Detection
DEEPFAKE_PROVIDER=mesonet
DEEPFAKE_DETECTION_ENABLED=true
DEEPFAKE_THRESHOLD=70

# MesoNet Configuration
MESONET_PYTHON=python
MESONET_REPO_DIR=/path/to/MesoNet
MESONET_WEIGHTS=/path/to/weights.h5
MESONET_FRAMES=16
MESONET_THRESHOLD=0.5

# Database
MONGO_URL=mongodb://localhost:27017/factify

# Google OAuth
GOOGLE_CLIENT_ID=your_client_id
```

See `.env.example` for all options.

## 🧪 Testing

```bash
# Run all tests
npm test

# Run frontend tests
cd frontend && npm test

# Run backend tests
cd backend && npm test
```

## 📊 API Endpoints

### Deepfake Detection

- `POST /api/deepfake/analyze/image` - Analyze uploaded image
- `POST /api/deepfake/analyze/video` - Analyze uploaded video
- `POST /api/deepfake/analyze/url` - Analyze remote URL
- `GET /api/deepfake/status` - Check service status

### Authentication

- `POST /api/auth/google` - Google OAuth login
- `POST /api/auth/logout` - Logout

### User Management

- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile

See full API documentation in the code.

## 🎯 Usage Examples

### Analyze an Image

```javascript
const formData = new FormData();
formData.append('file', imageFile);
formData.append('userId', currentUser.id);

const response = await fetch('/api/deepfake/analyze/image', {
  method: 'POST',
  body: formData
});

const result = await response.json();
console.log('Is Deepfake:', result.deepfakeAnalysis.isDeepfake);
console.log('Confidence:', result.deepfakeAnalysis.confidence);
```

### Analyze a YouTube Video

```javascript
const response = await fetch('/api/deepfake/analyze/url', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    url: 'https://youtube.com/watch?v=...',
    userId: currentUser.id
  })
});

const result = await response.json();
```

## 🚧 Development

### Start Development Server

```bash
# Start both frontend and backend
npm run dev

# Or start separately
npm run dev:frontend
npm run dev:backend
```

### Build for Production

```bash
npm run build
```

### Type Checking

```bash
npm run typecheck
```

### Code Formatting

```bash
npm run format.fix
```

## 🐛 Troubleshooting

### MesoNet Issues

See [MESONET_SETUP.md](./MESONET_SETUP.md) troubleshooting section.

### Common Issues

1. **MongoDB Connection Error**: Ensure MongoDB is running
2. **Port Already in Use**: Change PORT in `.env`
3. **Google OAuth Fails**: Check GOOGLE_CLIENT_ID configuration
4. **Python Not Found**: Set MESONET_PYTHON to full Python path

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 👥 Authors

- Your Name - Initial work

## 🙏 Acknowledgments

- [MesoNet](https://github.com/DariusAf/MesoNet) - Deepfake detection model
- TensorFlow team
- Open source community

## 📞 Support

For issues and questions:
- GitHub Issues: [Create an issue](https://github.com/yourusername/Factify_Frontend/issues)
- Email: support@factify.com

---

**Made with ❤️ for a safer digital world**