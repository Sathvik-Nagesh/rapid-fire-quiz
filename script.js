// Rapid Fire Quiz Platform - Main JavaScript
class RapidFireQuiz {
    constructor() {
        this.currentUser = null;
        this.currentQuiz = null;
        this.currentQuestionIndex = 0;
        this.userAnswers = {};
        this.timer = null;
        this.timeRemaining = 0;
        this.quizzes = [];
        this.participants = [];
        this.leaderboard = [];
        this.isAdmin = false;
        this.autoSaveInterval = null;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadData();
        this.updateStats();
        this.startAutoSave();
    }

    setupEventListeners() {
        // Navigation
        document.getElementById('homeBtn').addEventListener('click', () => this.showPage('homePage'));
        document.getElementById('leaderboardBtn').addEventListener('click', () => this.showPage('leaderboardPage'));
        document.getElementById('adminBtn').addEventListener('click', () => this.showPage('adminPage'));

        // Registration
        document.getElementById('registrationForm').addEventListener('submit', (e) => this.handleRegistration(e));
        document.getElementById('teamRegistration').addEventListener('change', (e) => this.toggleTeamRegistration(e));

        // Quiz
        document.getElementById('nextQuestion').addEventListener('click', () => this.nextQuestion());
        document.getElementById('prevQuestion').addEventListener('click', () => this.prevQuestion());
        document.getElementById('submitQuiz').addEventListener('click', () => this.submitQuiz());

        // Admin
        document.getElementById('quizForm').addEventListener('submit', (e) => this.handleCreateQuiz(e));
        document.getElementById('addQuestion').addEventListener('click', () => this.addQuestion());
        
        // Admin tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchAdminTab(e.target.dataset.tab));
        });

        // Leaderboard filters
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.filterLeaderboard(e.target.dataset.filter));
        });

        // Modal
        document.querySelector('.modal-close').addEventListener('click', () => this.hideModal());
        document.getElementById('modalConfirm').addEventListener('click', () => this.hideModal());

        // Prevent cheating
        document.addEventListener('keydown', (e) => this.preventCheating(e));
        document.addEventListener('contextmenu', (e) => e.preventDefault());
        document.addEventListener('selectstart', (e) => e.preventDefault());
    }

    // Page Management
    showPage(pageId) {
        document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
        document.getElementById(pageId).classList.add('active');
        
        // Update navigation
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-page="${pageId}"]`)?.classList.add('active');

        // Add animation classes
        const activePage = document.getElementById(pageId);
        activePage.classList.add('bounce-in');

        // Load page-specific data
        if (pageId === 'leaderboardPage') {
            this.updateLeaderboard();
        } else if (pageId === 'adminPage') {
            this.loadAdminData();
            // Ensure the first tab is active
            this.switchAdminTab('dashboard');
        }

        // Update page title for screen readers
        this.announcePageChange(pageId);
    }

    announcePageChange(pageId) {
        const pageNames = {
            'homePage': 'Home page',
            'quizPage': 'Quiz page',
            'leaderboardPage': 'Leaderboard page',
            'adminPage': 'Admin panel'
        };
        
        const announcement = pageNames[pageId] || 'Page';
        this.announceToScreenReader(`Navigated to ${announcement}`);
    }

    announceToScreenReader(message) {
        const announcement = document.createElement('div');
        announcement.setAttribute('aria-live', 'polite');
        announcement.setAttribute('aria-atomic', 'true');
        announcement.className = 'sr-only';
        announcement.textContent = message;
        document.body.appendChild(announcement);
        
        setTimeout(() => {
            document.body.removeChild(announcement);
        }, 1000);
    }

    // Registration System
    handleRegistration(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const userData = {
            id: Date.now().toString(),
            name: formData.get('name'),
            college: formData.get('college'),
            contact: formData.get('contact'),
            isTeam: formData.get('isTeam') === 'on',
            teamMembers: []
        };

        if (userData.isTeam) {
            userData.teamMembers = [
                { name: formData.get('member2'), contact: formData.get('member2Contact') },
                { name: formData.get('member3'), contact: formData.get('member3Contact') }
            ].filter(member => member.name && member.contact);
        }

        // Validate data
        if (!this.validateRegistration(userData)) {
            return;
        }

        // Check for duplicates
        if (this.participants.find(p => p.contact === userData.contact)) {
            this.showModal('Registration Error', 'This contact information is already registered.');
            return;
        }

        this.currentUser = userData;
        this.participants.push(userData);
        this.saveData();

        this.showModal('Registration Successful', 'Welcome to Rapid Fire! You can now start the quiz.');
        this.startQuiz();
    }

    validateRegistration(userData) {
        const errors = [];

        if (!userData.name || userData.name.trim().length < 2) {
            errors.push('Name must be at least 2 characters long.');
        }

        if (!userData.college || userData.college.trim().length < 2) {
            errors.push('College name must be at least 2 characters long.');
        }

        if (!userData.contact || !this.isValidContact(userData.contact)) {
            errors.push('Please enter a valid email or phone number.');
        }

        if (userData.isTeam && userData.teamMembers.length === 0) {
            errors.push('Please add at least one team member for team registration.');
        }

        if (userData.isTeam) {
            userData.teamMembers.forEach((member, index) => {
                if (!member.name || member.name.trim().length < 2) {
                    errors.push(`Team member ${index + 2} name is required.`);
                }
                if (!member.contact || !this.isValidContact(member.contact)) {
                    errors.push(`Team member ${index + 2} contact information is invalid.`);
                }
            });
        }

        if (errors.length > 0) {
            this.showModal('Validation Error', errors.join('\n'));
            return false;
        }

        return true;
    }

    isValidContact(contact) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
        return emailRegex.test(contact) || phoneRegex.test(contact.replace(/\s/g, ''));
    }

    toggleTeamRegistration(e) {
        const teamMembers = document.getElementById('teamMembers');
        teamMembers.style.display = e.target.checked ? 'block' : 'none';
    }

    // Quiz System
    startQuiz() {
        if (this.quizzes.length === 0) {
            this.showModal('No Quizzes Available', 'Please contact the administrator to add quizzes.');
            return;
        }

        this.currentQuiz = this.quizzes[0]; // Use first available quiz
        this.currentQuestionIndex = 0;
        this.userAnswers = {};
        this.showPage('quizPage');
        this.loadQuestion();
        this.startTimer();
    }

    loadQuestion() {
        const question = this.currentQuiz.questions[this.currentQuestionIndex];
        const isLastQuestion = this.currentQuestionIndex === this.currentQuiz.questions.length - 1;

        // Update question counter
        document.getElementById('questionCounter').textContent = 
            `Question ${this.currentQuestionIndex + 1} of ${this.currentQuiz.questions.length}`;

        // Update participant info
        const participantName = this.currentUser.isTeam ? 
            `${this.currentUser.name} (Team)` : this.currentUser.name;
        document.getElementById('participantInfo').textContent = `Participant: ${participantName}`;

        // Update question text
        document.getElementById('questionText').textContent = question.text;

        // Show/hide appropriate input type
        document.getElementById('questionOptions').style.display = 
            question.type === 'fill-in-blank' ? 'none' : 'block';
        document.getElementById('fillInBlank').style.display = 
            question.type === 'fill-in-blank' ? 'block' : 'none';

        // Load options for MCQ and True/False
        if (question.type === 'mcq' || question.type === 'true-false') {
            this.loadQuestionOptions(question);
        }

        // Load saved answer
        this.loadSavedAnswer(question);

        // Update navigation buttons
        document.getElementById('prevQuestion').disabled = this.currentQuestionIndex === 0;
        document.getElementById('nextQuestion').style.display = isLastQuestion ? 'none' : 'inline-block';
        document.getElementById('submitQuiz').style.display = isLastQuestion ? 'inline-block' : 'none';

        // Reset timer
        this.resetTimer();
    }

    loadQuestionOptions(question) {
        const optionsContainer = document.getElementById('questionOptions');
        optionsContainer.innerHTML = '';

        question.options.forEach((option, index) => {
            const optionElement = document.createElement('div');
            optionElement.className = 'option';
            optionElement.textContent = option;
            optionElement.addEventListener('click', () => this.selectOption(index));
            optionsContainer.appendChild(optionElement);
        });
    }

    selectOption(optionIndex) {
        // Remove previous selection
        document.querySelectorAll('.option').forEach(opt => opt.classList.remove('selected'));
        
        // Select new option
        document.querySelectorAll('.option')[optionIndex].classList.add('selected');
        
        // Save answer
        this.saveAnswer(optionIndex);
    }

    loadSavedAnswer(question) {
        const savedAnswer = this.userAnswers[this.currentQuestionIndex];
        if (savedAnswer !== undefined) {
            if (question.type === 'fill-in-blank') {
                document.getElementById('fillAnswer').value = savedAnswer;
            } else {
                const options = document.querySelectorAll('.option');
                if (options[savedAnswer]) {
                    options[savedAnswer].classList.add('selected');
                }
            }
        }
    }

    saveAnswer(answer) {
        this.userAnswers[this.currentQuestionIndex] = answer;
        this.autoSave();
    }

    nextQuestion() {
        if (this.currentQuestionIndex < this.currentQuiz.questions.length - 1) {
            this.currentQuestionIndex++;
            this.loadQuestion();
        }
    }

    prevQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.loadQuestion();
        }
    }

    submitQuiz() {
        this.stopTimer();
        const score = this.calculateScore();
        const timeTaken = this.calculateTimeTaken();
        
        const result = {
            userId: this.currentUser.id,
            userName: this.currentUser.name,
            college: this.currentUser.college,
            isTeam: this.currentUser.isTeam,
            score: score,
            timeTaken: timeTaken,
            totalQuestions: this.currentQuiz.questions.length,
            timestamp: new Date().toISOString()
        };

        this.leaderboard.push(result);
        this.leaderboard.sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            return a.timeTaken - b.timeTaken;
        });

        this.saveData();
        this.updateLeaderboard();
        
        this.showModal('Quiz Completed!', 
            `Your Score: ${score}/${this.currentQuiz.questions.length}\nTime Taken: ${timeTaken}s`);
        
        this.showPage('leaderboardPage');
    }

    calculateScore() {
        let score = 0;
        this.currentQuiz.questions.forEach((question, index) => {
            const userAnswer = this.userAnswers[index];
            if (userAnswer !== undefined) {
                if (question.type === 'fill-in-blank') {
                    if (userAnswer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim()) {
                        score++;
                    }
                } else {
                    if (userAnswer === question.correctAnswer) {
                        score++;
                    }
                }
            }
        });
        return score;
    }

    calculateTimeTaken() {
        return Math.max(0, this.currentQuiz.timePerQuestion * this.currentQuiz.questions.length - this.timeRemaining);
    }

    // Timer System
    startTimer() {
        this.timeRemaining = this.currentQuiz.timePerQuestion;
        this.updateTimerDisplay();
        this.timer = setInterval(() => {
            this.timeRemaining--;
            this.updateTimerDisplay();
            
            if (this.timeRemaining <= 0) {
                this.timeUp();
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    resetTimer() {
        this.stopTimer();
        this.timeRemaining = this.currentQuiz.timePerQuestion;
        this.updateTimerDisplay();
        this.startTimer();
    }

    updateTimerDisplay() {
        const progress = (this.timeRemaining / this.currentQuiz.timePerQuestion) * 100;
        const progressBar = document.getElementById('timerProgress');
        const timerText = document.getElementById('timerText');
        
        progressBar.style.width = `${progress}%`;
        timerText.textContent = `${this.timeRemaining}s`;
        
        // Change color based on time remaining
        progressBar.className = 'timer-progress';
        if (progress <= 20) {
            progressBar.classList.add('danger');
        } else if (progress <= 40) {
            progressBar.classList.add('warning');
        }
    }

    timeUp() {
        this.stopTimer();
        
        // Only show modal if we're actually in a quiz
        if (this.currentQuiz && this.currentQuestionIndex !== undefined) {
            this.showModal('Time Up!', 'Time is up for this question. Moving to next question...');
            
            if (this.currentQuestionIndex < this.currentQuiz.questions.length - 1) {
                setTimeout(() => {
                    this.hideModal();
                    this.nextQuestion();
                }, 2000);
            } else {
                setTimeout(() => {
                    this.hideModal();
                    this.submitQuiz();
                }, 2000);
            }
        }
    }

    // Anti-cheating measures
    preventCheating(e) {
        // Disable F12, Ctrl+Shift+I, Ctrl+U, etc.
        if (e.key === 'F12' || 
            (e.ctrlKey && e.shiftKey && e.key === 'I') ||
            (e.ctrlKey && e.key === 'u') ||
            (e.ctrlKey && e.key === 's') ||
            (e.ctrlKey && e.key === 'a')) {
            e.preventDefault();
            this.showModal('Action Blocked', 'This action is not allowed during the quiz.');
        }
    }

    // Auto-save functionality
    startAutoSave() {
        this.autoSaveInterval = setInterval(() => {
            this.autoSave();
        }, 5000); // Auto-save every 5 seconds
    }

    // Network resilience
    handleNetworkError(error) {
        console.error('Network error:', error);
        this.showModal('Connection Error', 'There was a problem with your connection. Your progress has been saved locally.');
    }

    // Enhanced error handling
    handleError(error, context = 'Unknown') {
        console.error(`Error in ${context}:`, error);
        
        const errorMessages = {
            'quiz': 'There was an error loading the quiz. Please try again.',
            'save': 'Failed to save your progress. Please check your connection.',
            'submit': 'Failed to submit your quiz. Please try again.',
            'load': 'Failed to load data. Please refresh the page.'
        };

        const message = errorMessages[context] || 'An unexpected error occurred. Please try again.';
        this.showModal('Error', message);
    }

    // Retry mechanism for failed operations
    async retryOperation(operation, maxRetries = 3, delay = 1000) {
        for (let i = 0; i < maxRetries; i++) {
            try {
                return await operation();
            } catch (error) {
                if (i === maxRetries - 1) throw error;
                await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
            }
        }
    }

    autoSave() {
        if (this.currentUser && this.currentQuiz) {
            const autoSaveData = {
                userId: this.currentUser.id,
                quizId: this.currentQuiz.id,
                questionIndex: this.currentQuestionIndex,
                answers: this.userAnswers,
                timeRemaining: this.timeRemaining,
                timestamp: new Date().toISOString()
            };
            localStorage.setItem('rapidFireAutoSave', JSON.stringify(autoSaveData));
        }
    }

    loadAutoSave() {
        const autoSaveData = localStorage.getItem('rapidFireAutoSave');
        if (autoSaveData) {
            try {
                const data = JSON.parse(autoSaveData);
                if (data.userId && data.quizId) {
                    this.currentUser = this.participants.find(p => p.id === data.userId);
                    this.currentQuiz = this.quizzes.find(q => q.id === data.quizId);
                    if (this.currentUser && this.currentQuiz) {
                        this.currentQuestionIndex = data.questionIndex || 0;
                        this.userAnswers = data.answers || {};
                        this.timeRemaining = data.timeRemaining || this.currentQuiz.timePerQuestion;
                        return true;
                    }
                }
            } catch (e) {
                console.error('Error loading auto-save data:', e);
            }
        }
        return false;
    }

    // Leaderboard System
    updateLeaderboard() {
        const leaderboardList = document.getElementById('leaderboardList');
        leaderboardList.innerHTML = '';

        this.leaderboard.forEach((participant, index) => {
            const item = document.createElement('div');
            item.className = `leaderboard-item rank-${index + 1}`;
            
            item.innerHTML = `
                <div class="rank">${index + 1}</div>
                <div class="participant-info">
                    <div class="participant-name">${participant.userName}${participant.isTeam ? ' (Team)' : ''}</div>
                    <div class="participant-college">${participant.college}</div>
                </div>
                <div class="score-info">
                    <div class="score">${participant.score}/${participant.totalQuestions}</div>
                    <div class="time-taken">${participant.timeTaken}s</div>
                </div>
            `;
            
            leaderboardList.appendChild(item);
        });
    }

    filterLeaderboard(filter) {
        // Update filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');

        // Filter logic would go here
        // For now, just update the display
        this.updateLeaderboard();
    }

    // Admin System
    loadAdminData() {
        this.updateAdminStats();
        this.loadQuizzesList();
        this.loadRecentActivity();
    }

    updateAdminStats() {
        document.getElementById('adminTotalParticipants').textContent = this.participants.length;
        document.getElementById('adminActiveQuizzes').textContent = this.quizzes.length;
        document.getElementById('adminCompletedQuizzes').textContent = this.leaderboard.length;
    }

    loadQuizzesList() {
        const quizzesList = document.getElementById('quizzesList');
        quizzesList.innerHTML = '';

        this.quizzes.forEach(quiz => {
            const quizItem = document.createElement('div');
            quizItem.className = 'quiz-item';
            quizItem.innerHTML = `
                <h4>${quiz.name}</h4>
                <p>${quiz.description}</p>
                <div class="quiz-meta">
                    <span>Questions: ${quiz.questions.length}</span>
                    <span>Time per Question: ${quiz.timePerQuestion}s</span>
                </div>
                <div class="quiz-actions">
                    <button class="btn btn-primary" onclick="quizApp.editQuiz('${quiz.id}')">Edit</button>
                    <button class="btn btn-danger" onclick="quizApp.deleteQuiz('${quiz.id}')">Delete</button>
                </div>
            `;
            quizzesList.appendChild(quizItem);
        });
    }

    loadRecentActivity() {
        const activityList = document.getElementById('recentActivity');
        activityList.innerHTML = '';

        const recentSubmissions = this.leaderboard
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
            .slice(0, 5);

        recentSubmissions.forEach(submission => {
            const activityItem = document.createElement('div');
            activityItem.className = 'activity-item';
            activityItem.innerHTML = `
                <div class="activity-content">
                    <strong>${submission.userName}</strong> completed quiz with score ${submission.score}
                </div>
                <div class="activity-time">${new Date(submission.timestamp).toLocaleTimeString()}</div>
            `;
            activityList.appendChild(activityItem);
        });
    }

    switchAdminTab(tabName) {
        console.log('Switching to admin tab:', tabName);
        
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        const activeButton = document.querySelector(`[data-tab="${tabName}"]`);
        if (activeButton) {
            activeButton.classList.add('active');
        }

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        const activeTab = document.getElementById(`${tabName}Tab`);
        if (activeTab) {
            activeTab.classList.add('active');
        } else {
            console.error('Tab not found:', `${tabName}Tab`);
        }
    }

    handleCreateQuiz(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        
        const quiz = {
            id: Date.now().toString(),
            name: formData.get('quizName'),
            description: formData.get('description'),
            timePerQuestion: parseInt(formData.get('timePerQuestion')),
            questions: this.getQuestionsFromForm(),
            createdAt: new Date().toISOString()
        };

        this.quizzes.push(quiz);
        this.saveData();
        this.loadQuizzesList();
        this.updateStats();

        this.showModal('Quiz Created', 'Quiz has been created successfully!');
        e.target.reset();
    }

    getQuestionsFromForm() {
        const questions = [];
        const questionElements = document.querySelectorAll('.question-item');
        
        questionElements.forEach(element => {
            const question = {
                text: element.querySelector('input[name="questionText"]').value,
                type: element.querySelector('select[name="questionType"]').value,
                options: [],
                correctAnswer: element.querySelector('input[name="correctAnswer"]').value
            };

            if (question.type === 'mcq' || question.type === 'true-false') {
                const optionInputs = element.querySelectorAll('input[name^="option"]');
                optionInputs.forEach(input => {
                    if (input.value.trim()) {
                        question.options.push(input.value.trim());
                    }
                });
            }

            if (question.text && question.correctAnswer) {
                questions.push(question);
            }
        });

        return questions;
    }

    addQuestion() {
        const questionsList = document.getElementById('questionsList');
        const questionIndex = questionsList.children.length;
        
        const questionItem = document.createElement('div');
        questionItem.className = 'question-item';
        questionItem.innerHTML = `
            <h5>Question ${questionIndex + 1}</h5>
            <div class="question-actions">
                <button type="button" onclick="this.parentElement.parentElement.remove()">Delete</button>
            </div>
            <div class="form-group">
                <label>Question Text *</label>
                <input type="text" name="questionText" required>
            </div>
            <div class="form-group">
                <label>Question Type *</label>
                <select name="questionType" onchange="quizApp.updateQuestionType(this)">
                    <option value="mcq">Multiple Choice</option>
                    <option value="true-false">True/False</option>
                    <option value="fill-in-blank">Fill in the Blank</option>
                </select>
            </div>
            <div class="question-options" id="options-${questionIndex}">
                <div class="form-group">
                    <label>Option 1 *</label>
                    <input type="text" name="option1" required>
                </div>
                <div class="form-group">
                    <label>Option 2 *</label>
                    <input type="text" name="option2" required>
                </div>
                <div class="form-group">
                    <label>Option 3</label>
                    <input type="text" name="option3">
                </div>
                <div class="form-group">
                    <label>Option 4</label>
                    <input type="text" name="option4">
                </div>
            </div>
            <div class="form-group">
                <label>Correct Answer *</label>
                <input type="text" name="correctAnswer" required>
            </div>
        `;
        
        questionsList.appendChild(questionItem);
    }

    updateQuestionType(selectElement) {
        const questionItem = selectElement.closest('.question-item');
        const optionsContainer = questionItem.querySelector('.question-options');
        
        if (selectElement.value === 'fill-in-blank') {
            optionsContainer.style.display = 'none';
        } else {
            optionsContainer.style.display = 'block';
        }
    }

    editQuiz(quizId) {
        const quiz = this.quizzes.find(q => q.id === quizId);
        if (!quiz) {
            this.showModal('Error', 'Quiz not found.');
            return;
        }

        // Switch to create quiz tab and populate form
        this.switchAdminTab('createQuiz');
        
        // Populate form with existing quiz data
        document.getElementById('quizName').value = quiz.name;
        document.getElementById('quizDescription').value = quiz.description || '';
        document.getElementById('timePerQuestion').value = quiz.timePerQuestion;
        
        // Clear existing questions
        document.getElementById('questionsList').innerHTML = '';
        
        // Add existing questions
        quiz.questions.forEach((question, index) => {
            this.addQuestion();
            const questionElement = document.querySelectorAll('.question-item')[index];
            if (questionElement) {
                questionElement.querySelector('input[name="questionText"]').value = question.text;
                questionElement.querySelector('select[name="questionType"]').value = question.type;
                questionElement.querySelector('input[name="correctAnswer"]').value = question.correctAnswer;
                
                // Populate options for MCQ and True/False
                if (question.type === 'mcq' || question.type === 'true-false') {
                    question.options.forEach((option, optionIndex) => {
                        const optionInput = questionElement.querySelector(`input[name="option${optionIndex + 1}"]`);
                        if (optionInput) {
                            optionInput.value = option;
                        }
                    });
                }
                
                // Update question type display
                this.updateQuestionType(questionElement.querySelector('select[name="questionType"]'));
            }
        });

        // Store editing state
        this.editingQuizId = quizId;
        
        // Update form submit button
        const submitBtn = document.querySelector('#quizForm button[type="submit"]');
        submitBtn.textContent = 'Update Quiz';
        submitBtn.onclick = (e) => this.updateQuiz(e, quizId);
        
        this.showModal('Edit Quiz', `Editing quiz: ${quiz.name}`);
    }

    updateQuiz(e, quizId) {
        e.preventDefault();
        const formData = new FormData(e.target);
        
        const updatedQuiz = {
            id: quizId,
            name: formData.get('quizName'),
            description: formData.get('description'),
            timePerQuestion: parseInt(formData.get('timePerQuestion')),
            questions: this.getQuestionsFromForm(),
            createdAt: this.quizzes.find(q => q.id === quizId).createdAt,
            updatedAt: new Date().toISOString()
        };

        // Update quiz in array
        const index = this.quizzes.findIndex(q => q.id === quizId);
        if (index !== -1) {
            this.quizzes[index] = updatedQuiz;
            this.saveData();
            this.loadQuizzesList();
            this.updateStats();

            this.showModal('Quiz Updated', 'Quiz has been updated successfully!');
            
            // Reset form
            e.target.reset();
            document.getElementById('questionsList').innerHTML = '';
            
            // Reset submit button
            const submitBtn = document.querySelector('#quizForm button[type="submit"]');
            submitBtn.textContent = 'Create Quiz';
            submitBtn.onclick = null;
            
            this.editingQuizId = null;
        }
    }

    deleteQuiz(quizId) {
        if (confirm('Are you sure you want to delete this quiz?')) {
            this.quizzes = this.quizzes.filter(q => q.id !== quizId);
            this.saveData();
            this.loadQuizzesList();
            this.updateStats();
        }
    }

    // Utility Functions
    updateStats() {
        document.getElementById('totalParticipants').textContent = this.participants.length;
        document.getElementById('activeQuizzes').textContent = this.quizzes.length;
    }

    showModal(title, message) {
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalMessage').textContent = message;
        document.getElementById('modal').classList.add('active');
    }

    hideModal() {
        document.getElementById('modal').classList.remove('active');
    }

    showLoading() {
        document.getElementById('loadingOverlay').classList.add('active');
    }

    hideLoading() {
        document.getElementById('loadingOverlay').classList.remove('active');
    }

    // Data Management - Enhanced for 100+ users
    saveData() {
        try {
            // Save data with compression for large datasets
            const data = {
                participants: this.participants,
                quizzes: this.quizzes,
                leaderboard: this.leaderboard,
                timestamp: new Date().toISOString(),
                version: '1.0.0'
            };
            
            // Check localStorage quota
            const dataString = JSON.stringify(data);
            if (dataString.length > 5 * 1024 * 1024) { // 5MB limit
                this.showModal('Storage Warning', 'Data is getting large. Consider using server storage for better performance.');
            }
            
            localStorage.setItem('rapidFireData', dataString);
            
            // Also save individual collections for better performance
            localStorage.setItem('rapidFireParticipants', JSON.stringify(this.participants));
            localStorage.setItem('rapidFireQuizzes', JSON.stringify(this.quizzes));
            localStorage.setItem('rapidFireLeaderboard', JSON.stringify(this.leaderboard));
            
            // Sync with server if available
            if (window.rapidFireServer) {
                window.rapidFireServer.syncData();
            }
            
        } catch (error) {
            console.error('Failed to save data:', error);
            this.showModal('Save Error', 'Failed to save data. Please check your browser storage.');
        }
    }

    loadData() {
        const data = localStorage.getItem('rapidFireData');
        if (data) {
            try {
                const parsedData = JSON.parse(data);
                this.participants = parsedData.participants || [];
                this.quizzes = parsedData.quizzes || [];
                this.leaderboard = parsedData.leaderboard || [];
            } catch (e) {
                console.error('Error loading data:', e);
            }
        }

        // Load sample data if none exists
        if (this.quizzes.length === 0) {
            this.loadSampleData();
        }
    }

    loadSampleData() {
        const sampleQuiz = {
            id: 'sample-quiz-1',
            name: 'Technical Knowledge Quiz',
            description: 'Test your technical knowledge with this sample quiz',
            timePerQuestion: 30,
            questions: [
                {
                    text: 'What does HTML stand for?',
                    type: 'mcq',
                    options: ['HyperText Markup Language', 'High Tech Modern Language', 'Home Tool Markup Language', 'Hyperlink and Text Markup Language'],
                    correctAnswer: 0
                },
                {
                    text: 'JavaScript is a programming language.',
                    type: 'true-false',
                    options: ['True', 'False'],
                    correctAnswer: 0
                },
                {
                    text: 'The capital of France is _____.',
                    type: 'fill-in-blank',
                    options: [],
                    correctAnswer: 'Paris'
                },
                {
                    text: 'Which of the following is NOT a CSS property?',
                    type: 'mcq',
                    options: ['color', 'margin', 'function', 'padding'],
                    correctAnswer: 2
                },
                {
                    text: 'React is a JavaScript library for building user interfaces.',
                    type: 'true-false',
                    options: ['True', 'False'],
                    correctAnswer: 0
                }
            ],
            createdAt: new Date().toISOString()
        };

        this.quizzes.push(sampleQuiz);
        this.saveData();
    }
}

// Initialize the application
const quizApp = new RapidFireQuiz();

// Handle fill-in-blank input
document.addEventListener('input', (e) => {
    if (e.target.id === 'fillAnswer') {
        quizApp.saveAnswer(e.target.value);
    }
});

// Handle page visibility change for anti-cheating
document.addEventListener('visibilitychange', () => {
    if (document.hidden && quizApp.currentQuiz) {
        quizApp.showModal('Warning', 'Switching tabs during the quiz is not allowed!');
    }
});

// Handle beforeunload for auto-save
window.addEventListener('beforeunload', () => {
    if (quizApp.currentQuiz) {
        quizApp.autoSave();
    }
});

// Load auto-save data on page load
window.addEventListener('load', () => {
    if (quizApp.loadAutoSave()) {
        quizApp.showModal('Resume Quiz', 'We found an incomplete quiz. Would you like to resume?');
        // Auto-resume after 3 seconds
        setTimeout(() => {
            quizApp.hideModal();
            quizApp.showPage('quizPage');
            quizApp.loadQuestion();
            quizApp.startTimer();
        }, 3000);
    }
});
