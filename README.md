# Rapid Fire - Quiz Platform

A robust and visually striking quiz platform built with Neo-Brutalism design principles for inter-college technical fests.

## 🚀 Features

### Core Functionality
- **User Registration**: Individual and team registration with validation
- **Multiple Question Types**: MCQ, True/False, and Fill-in-the-blank questions
- **Real-time Timer**: Animated countdown with visual feedback
- **Auto-save**: Progress automatically saved every 5 seconds
- **Anti-cheating**: Disabled copy-paste, tab switching detection, and session management
- **Live Leaderboard**: Real-time scoring and ranking system
- **Admin Panel**: Complete quiz management system

### Design Features
- **Neo-Brutalism Aesthetic**: Bold colors, thick borders, high contrast
- **Responsive Design**: Works on desktop and mobile devices
- **Accessibility**: Keyboard navigation and screen reader support
- **Smooth Animations**: Engaging transitions and interactions

## 🎨 Design System

### Color Palette
- **Primary**: #FF6B35 (Orange)
- **Secondary**: #004E89 (Blue)
- **Accent**: #FFD23F (Yellow)
- **Success**: #06D6A0 (Green)
- **Danger**: #F72585 (Pink)
- **Warning**: #FFBE0B (Amber)

### Typography
- **Font**: Space Grotesk
- **Weights**: 300, 400, 500, 600, 700
- **Style**: Bold, uppercase headings with letter spacing

## 🛠️ Technical Features

### Security
- Disabled right-click and keyboard shortcuts
- Tab switching detection
- Session timeout handling
- Input validation and sanitization

### Performance
- Local storage for data persistence
- Auto-save functionality
- Optimized animations
- Lazy loading of components

### Accessibility
- ARIA labels and roles
- Keyboard navigation
- High contrast mode support
- Screen reader compatibility

## 📱 Usage

### For Participants
1. Register with your details (individual or team)
2. Start the quiz when ready
3. Answer questions within the time limit
4. View your results on the leaderboard

### For Administrators
1. Access the admin panel
2. Create new quizzes with questions
3. Monitor participant activity
4. View analytics and reports

## 🔧 Setup

1. Clone or download the project files
2. Open `index.html` in a web browser
3. No additional setup required - runs entirely in the browser

## 📁 File Structure

```
rapid-fire-quiz/
├── index.html          # Main HTML file
├── styles.css          # Neo-Brutalism CSS styles
├── script.js           # Main JavaScript functionality
├── manifest.json       # PWA manifest
└── README.md          # This file
```

## 🎯 Question Types

### Multiple Choice Questions (MCQ)
- 2-4 answer options
- Single correct answer
- Visual selection feedback

### True/False Questions
- Binary choice format
- Clear visual indicators
- Quick response time

### Fill-in-the-Blank Questions
- Text input field
- Case-insensitive matching
- Trimmed whitespace handling

## ⏱️ Timer System

- **Visual Progress Bar**: Shrinks in real-time
- **Color Changes**: Green → Yellow → Red as time runs out
- **Numerical Display**: Shows remaining seconds
- **Auto-submit**: Moves to next question when time expires

## 🏆 Scoring System

- **Automatic Grading**: Instant score calculation
- **Time Bonus**: Faster completion gets higher ranking
- **Real-time Updates**: Leaderboard updates immediately
- **Detailed Results**: Score breakdown and time analysis

## 🔒 Anti-Cheating Measures

- **Copy-Paste Disabled**: Prevents answer copying
- **Tab Switching Detection**: Warns against leaving the quiz
- **Session Management**: Prevents multiple simultaneous sessions
- **Input Validation**: Ensures legitimate answers only

## 📊 Admin Features

### Quiz Management
- Create, edit, and delete quizzes
- Add questions with different types
- Set time limits per question
- Preview quiz before publishing

### Analytics Dashboard
- Participant statistics
- Completion rates
- Average scores
- Time analysis

### Real-time Monitoring
- Active participants
- Live leaderboard updates
- Recent activity feed
- System status

## 🎨 Customization

### Colors
Modify the CSS custom properties in `styles.css`:
```css
:root {
    --primary: #FF6B35;
    --secondary: #004E89;
    --accent: #FFD23F;
    /* ... other colors */
}
```

### Timer Settings
Adjust timer behavior in `script.js`:
```javascript
// Auto-save interval (milliseconds)
this.autoSaveInterval = setInterval(() => {
    this.autoSave();
}, 5000);
```

## 🚀 Future Enhancements

- [ ] Real-time multiplayer functionality
- [ ] Advanced analytics and reporting
- [ ] Custom themes and branding
- [ ] Export results to CSV/PDF
- [ ] Integration with external systems
- [ ] Mobile app version

## 📄 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit issues and pull requests.

## 📞 Support

For support or questions, please contact the development team or create an issue in the project repository.

---

**Rapid Fire Quiz Platform** - Built with ❤️ for technical education and competition.
