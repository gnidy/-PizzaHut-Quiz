// Pizza Hut Supervisor Quiz - Interactive JavaScript Logic

class PizzaHutQuiz {
    constructor() {
        this.currentScreen = 'welcome-screen';
        this.currentMode = null;
        this.currentCategory = null;
        this.currentQuestions = [];
        this.currentQuestionIndex = 0;
        this.score = 0;
        this.streak = 0;
        this.level = 1;
        this.totalScore = 0;
        this.correctAnswers = 0;
        this.incorrectAnswers = 0;
        this.skippedQuestions = 0;
        this.startTime = null;
        this.timerInterval = null;
        this.userAnswers = [];
        this.studyIndex = 0;
        this.achievements = [];
        this.categoryProgress = {};
        
        // Validate quiz data exists
        if (typeof quizData === 'undefined' || !quizData.questions) {
            console.error('Quiz data not loaded properly');
            return;
        }
        
        console.log('Quiz data loaded:', quizData.questions.length, 'questions');
        
        // Initialize category progress
        this.initializeCategoryProgress();
        
        // Load saved progress
        this.loadProgress();
        
        // Update UI
        this.updateStats();
    }
    
    initializeCategoryProgress() {
        if (!quizData || !quizData.metadata || !quizData.metadata.categories) {
            console.error('Quiz metadata not available');
            return;
        }
        
        const allCategories = [...quizData.metadata.categories, 'General'];
        console.log('Initializing categories:', allCategories);
        
        allCategories.forEach(category => {
            this.categoryProgress[category] = {
                attempted: 0,
                correct: 0,
                total: this.getQuestionsByCategory(category).length
            };
        });
        
        console.log('Category progress initialized:', this.categoryProgress);
    }
    
    getQuestionsByCategory(category) {
        // Safety check for quiz data
        if (!quizData || !quizData.questions) {
            console.error('Quiz questions not available');
            return [];
        }
        
        // For now, we'll categorize questions based on their content
        // In a real implementation, questions would have category metadata
        const categoryKeywords = {
            'Food Safety': ['food safety', 'temperature', 'contamination', 'bacteria', 'handwashing', 'clean', 'sanit'],
            'Pizza Hut Operations': ['pizza hut', 'station', 'champion', 'restaurant', 'operations', 'dispatch'],
            'Americana Values': ['americana', 'values', 'vision', 'honesty', 'integrity', 'customer obsession'],
            'Dough Preparation': ['dough', 'pan', 'mixing', 'proofer', 'flour', 'water', 'oil'],
            'Cooking Procedures': ['cooking', 'oven', 'temperature', 'reheat', 'hot', 'cold'],
            'Customer Service': ['customer', 'guest', 'service', 'experience', 'survey'],
            'Delivery Operations': ['delivery', 'driver', 'dispatch', 'aggregators']
        };
        
        // If category is General, return all questions that don't fit other categories
        if (category === 'General') {
            const categorizedQuestions = new Set();
            Object.keys(categoryKeywords).forEach(cat => {
                if (cat !== 'General') {
                    const catQuestions = this.getQuestionsByCategory(cat);
                    catQuestions.forEach(q => categorizedQuestions.add(q.id));
                }
            });
            return quizData.questions.filter(q => !categorizedQuestions.has(q.id));
        }
        
        return quizData.questions.filter(question => {
            if (!question || !question.question) return false;
            const questionText = question.question.toLowerCase();
            return categoryKeywords[category].some(keyword => 
                questionText.includes(keyword.toLowerCase())
            );
        });
    }
    
    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById(screenId).classList.add('active');
        this.currentScreen = screenId;
    }
    
    startQuiz(mode) {
        this.currentMode = mode;
        this.score = 0;
        this.correctAnswers = 0;
        this.incorrectAnswers = 0;
        this.skippedQuestions = 0;
        this.userAnswers = [];
        this.startTime = Date.now();
        
        if (mode === 'category') {
            this.showScreen('category-screen');
        } else if (mode === 'study') {
            this.startStudyMode();
        } else {
            this.generateQuestions(mode);
            this.showScreen('quiz-screen');
            this.displayQuestion();
            this.startTimer();
        }
    }
    
    selectCategory(category) {
        this.currentCategory = category;
        this.generateQuestions('category');
        this.showScreen('quiz-screen');
        this.displayQuestion();
        this.startTimer();
    }
    
    generateQuestions(mode) {
        let questions = [];
        
        switch(mode) {
            case 'quick':
                // Random 10 questions
                questions = this.shuffleArray([...quizData.questions]).slice(0, 10);
                break;
            case 'category':
                // Questions from selected category
                questions = this.getQuestionsByCategory(this.currentCategory);
                questions = this.shuffleArray(questions);
                break;
            case 'marathon':
                // All questions
                questions = this.shuffleArray([...quizData.questions]);
                break;
            default:
                questions = this.shuffleArray([...quizData.questions]).slice(0, 10);
        }
        
        this.currentQuestions = questions;
        this.currentQuestionIndex = 0;
    }
    
    shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }
    
    displayQuestion() {
        if (this.currentQuestionIndex >= this.currentQuestions.length) {
            this.endQuiz();
            return;
        }
        
        const question = this.currentQuestions[this.currentQuestionIndex];
        const category = this.determineCategory(question);
        
        // Update question info
        document.getElementById('current-question').textContent = this.currentQuestionIndex + 1;
        document.getElementById('total-questions').textContent = this.currentQuestions.length;
        document.getElementById('question-category').textContent = category;
        document.getElementById('question-text').textContent = question.question;
        
        // Display options
        const optionsContainer = document.getElementById('options-container');
        optionsContainer.innerHTML = '';
        
        question.options.forEach((option, index) => {
            const optionElement = document.createElement('div');
            optionElement.className = 'option';
            optionElement.onclick = () => this.selectAnswer(index);
            
            const letter = String.fromCharCode(65 + index); // A, B, C, D, E
            optionElement.innerHTML = `
                <div class="option-letter">${letter}</div>
                <div class="option-text">${option}</div>
            `;
            
            optionsContainer.appendChild(optionElement);
        });
        
        // Reset feedback and buttons
        document.getElementById('feedback').className = 'feedback';
        document.getElementById('feedback').innerHTML = '';
        document.getElementById('next-btn').disabled = true;
        document.getElementById('skip-btn').disabled = false;
    }
    
    determineCategory(question) {
        const questionText = question.question.toLowerCase();
        const categoryKeywords = {
            'Food Safety': ['food safety', 'temperature', 'contamination', 'bacteria', 'handwashing', 'clean', 'sanit'],
            'Pizza Hut Operations': ['pizza hut', 'station', 'champion', 'restaurant', 'operations', 'dispatch'],
            'Americana Values': ['americana', 'values', 'vision', 'honesty', 'integrity', 'customer obsession'],
            'Dough Preparation': ['dough', 'pan', 'mixing', 'proofer', 'flour', 'water', 'oil'],
            'Cooking Procedures': ['cooking', 'oven', 'temperature', 'reheat', 'hot', 'cold'],
            'Customer Service': ['customer', 'guest', 'service', 'experience', 'survey'],
            'Delivery Operations': ['delivery', 'driver', 'dispatch', 'aggregators']
        };
        
        for (const [category, keywords] of Object.entries(categoryKeywords)) {
            if (keywords.some(keyword => questionText.includes(keyword.toLowerCase()))) {
                return category;
            }
        }
        
        return 'General';
    }
    
    selectAnswer(answerIndex) {
        // Safety check for question existence
        if (!this.currentQuestions || this.currentQuestionIndex >= this.currentQuestions.length) {
            console.error('Invalid question index or no questions available');
            return;
        }
        
        const question = this.currentQuestions[this.currentQuestionIndex];
        if (!question) {
            console.error('Question is undefined at index:', this.currentQuestionIndex);
            return;
        }
        
        const isCorrect = question.answer === String.fromCharCode(65 + answerIndex);
        
        // Store user answer
        this.userAnswers.push({
            question: question,
            selectedAnswer: answerIndex,
            correct: isCorrect
        });
        
        // Update category progress with safety checks
        const category = this.determineCategory(question);
        console.log('Category determined:', category, 'Question:', question.question.substring(0, 50));
        
        if (!this.categoryProgress) {
            console.error('categoryProgress is not initialized');
            this.categoryProgress = {};
        }
        
        if (!this.categoryProgress[category]) {
            console.log('Initializing category:', category);
            this.categoryProgress[category] = {
                attempted: 0,
                correct: 0,
                total: 0
            };
        }
        
        this.categoryProgress[category].attempted++;
        
        // Update statistics
        if (isCorrect) {
            this.correctAnswers++;
            this.score += this.calculatePoints();
            this.streak++;
            this.categoryProgress[category].correct++;
            this.showFeedback(true, question);
        } else {
            this.incorrectAnswers++;
            this.streak = 0;
            this.showFeedback(false, question);
        }
        
        // Update UI
        this.updateStats();
        this.markSelectedAnswer(answerIndex, isCorrect);
        
        // Disable further selection and enable next button
        document.getElementById('skip-btn').disabled = true;
        document.getElementById('next-btn').disabled = false;
    }
    
    calculatePoints() {
        let points = 10;
        
        // Bonus points for streak
        if (this.streak > 1) {
            points += Math.min(this.streak * 2, 20);
        }
        
        // Bonus points for difficult questions (longer questions might be harder)
        const question = this.currentQuestions[this.currentQuestionIndex];
        if (question.question.length > 100) {
            points += 5;
        }
        
        return points;
    }
    
    showFeedback(isCorrect, question) {
        const feedbackElement = document.getElementById('feedback');
        feedbackElement.className = `feedback show ${isCorrect ? 'correct' : 'incorrect'}`;
        
        if (isCorrect) {
            feedbackElement.innerHTML = `
                <i class="fas fa-check-circle"></i>
                <strong>Correct!</strong> Well done! You earned ${this.calculatePoints()} points.
                ${this.streak > 1 ? `<br>🔥 Streak: ${this.streak} in a row!` : ''}
            `;
        } else {
            const correctAnswer = question.options[question.answer.charCodeAt(0) - 65];
            feedbackElement.innerHTML = `
                <i class="fas fa-times-circle"></i>
                <strong>Not quite right.</strong> The correct answer is: <strong>${correctAnswer}</strong>
                <br><small>Keep learning and you'll get it next time!</small>
            `;
        }
    }
    
    markSelectedAnswer(selectedIndex, isCorrect) {
        const options = document.querySelectorAll('.option');
        options.forEach((option, index) => {
            option.onclick = null; // Disable clicking
            if (index === selectedIndex) {
                option.classList.add(isCorrect ? 'correct' : 'incorrect');
            } else if (index === this.currentQuestions[this.currentQuestionIndex].answer.charCodeAt(0) - 65) {
                option.classList.add('correct');
            }
        });
    }
    
    skipQuestion() {
        this.skippedQuestions++;
        this.streak = 0;
        this.userAnswers.push({
            question: this.currentQuestions[this.currentQuestionIndex],
            selectedAnswer: null,
            correct: false,
            skipped: true
        });
        
        this.nextQuestion();
    }
    
    nextQuestion() {
        this.currentQuestionIndex++;
        this.displayQuestion();
    }
    
    startTimer() {
        this.timerInterval = setInterval(() => {
            const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
            const minutes = Math.floor(elapsed / 60);
            const seconds = elapsed % 60;
            document.getElementById('timer').textContent = 
                `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }, 1000);
    }
    
    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }
    
    endQuiz() {
        this.stopTimer();
        const totalTime = Math.floor((Date.now() - this.startTime) / 1000);
        
        // Update total score and level
        this.totalScore += this.score;
        this.updateLevel();
        
        // Check for achievements
        this.checkAchievements();
        
        // Save progress
        this.saveProgress();
        
        // Display results
        this.displayResults(totalTime);
    }
    
    updateLevel() {
        const newLevel = Math.floor(this.totalScore / 100) + 1;
        if (newLevel > this.level) {
            this.level = newLevel;
            this.showLevelUpNotification();
        }
    }
    
    showLevelUpNotification() {
        // Create a temporary notification
        const notification = document.createElement('div');
        notification.className = 'level-up-notification';
        notification.innerHTML = `
            <i class="fas fa-level-up-alt"></i>
            <h3>Level Up!</h3>
            <p>You're now Level ${this.level}!</p>
        `;
        notification.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: linear-gradient(135deg, #ffc627, #ffdb4d);
            color: white;
            padding: 30px;
            border-radius: 15px;
            text-align: center;
            z-index: 1000;
            animation: bounce 0.5s ease-out;
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 3000);
    }
    
    checkAchievements() {
        const newAchievements = [];
        
        // Perfect score achievement
        if (this.correctAnswers === this.currentQuestions.length && this.currentQuestions.length > 0) {
            newAchievements.push({ name: 'Perfect Score!', icon: '🏆', description: 'Answered all questions correctly!' });
        }
        
        // Streak achievements
        if (this.streak >= 10) {
            newAchievements.push({ name: 'On Fire!', icon: '🔥', description: '10+ correct answers in a row!' });
        } else if (this.streak >= 5) {
            newAchievements.push({ name: 'Hot Streak!', icon: '⚡', description: '5+ correct answers in a row!' });
        }
        
        // Speed achievements
        const totalTime = Math.floor((Date.now() - this.startTime) / 1000);
        const avgTimePerQuestion = totalTime / this.currentQuestions.length;
        
        if (avgTimePerQuestion < 10) {
            newAchievements.push({ name: 'Speed Demon!', icon: '⚡', description: 'Average under 10 seconds per question!' });
        }
        
        // Category master achievements
        for (const [category, progress] of Object.entries(this.categoryProgress)) {
            if (progress.correct >= progress.total && progress.total > 0) {
                newAchievements.push({ 
                    name: `${category} Master!`, 
                    icon: '👑', 
                    description: `Mastered all ${category} questions!` 
                });
            }
        }
        
        this.achievements.push(...newAchievements);
        return newAchievements;
    }
    
    displayResults(totalTime) {
        const percentage = Math.round((this.correctAnswers / this.currentQuestions.length) * 100);
        const minutes = Math.floor(totalTime / 60);
        const seconds = totalTime % 60;
        
        // Update result emoji based on performance
        let emoji = '🎉';
        if (percentage >= 90) emoji = '🏆';
        else if (percentage >= 80) emoji = '🎯';
        else if (percentage >= 70) emoji = '👍';
        else if (percentage >= 60) emoji = '😊';
        else emoji = '📚';
        
        document.getElementById('result-emoji').textContent = emoji;
        document.getElementById('score-percentage').textContent = `${percentage}%`;
        document.getElementById('correct-answers').textContent = this.correctAnswers;
        document.getElementById('total-answered').textContent = this.currentQuestions.length;
        document.getElementById('total-time').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        // Display achievements
        const achievementsContainer = document.getElementById('achievements');
        achievementsContainer.innerHTML = '';
        
        const newAchievements = this.checkAchievements();
        if (newAchievements.length > 0) {
            achievementsContainer.innerHTML = '<h3>New Achievements!</h3>';
            newAchievements.forEach(achievement => {
                const achievementElement = document.createElement('div');
                achievementElement.className = 'achievement';
                achievementElement.innerHTML = `
                    ${achievement.icon} ${achievement.name}
                `;
                achievementsContainer.appendChild(achievementElement);
            });
        }
        
        // Display category performance
        this.displayCategoryPerformance();
        
        this.showScreen('results-screen');
    }
    
    displayCategoryPerformance() {
        const performanceContainer = document.getElementById('category-performance');
        performanceContainer.innerHTML = '';
        
        for (const [category, progress] of Object.entries(this.categoryProgress)) {
            if (progress && progress.attempted > 0) {
                const percentage = Math.round((progress.correct / progress.attempted) * 100);
                const performanceItem = document.createElement('div');
                performanceItem.className = 'performance-item';
                performanceItem.innerHTML = `
                    <span>${category}</span>
                    <span>${progress.correct}/${progress.attempted} (${percentage}%)</span>
                `;
                performanceContainer.appendChild(performanceItem);
            }
        }
    }
    
    startStudyMode() {
        this.studyIndex = 0;
        this.currentQuestions = [...quizData.questions];
        this.showScreen('study-screen');
        this.displayStudyQuestion();
    }
    
    displayStudyQuestion() {
        if (this.studyIndex >= this.currentQuestions.length) {
            this.studyIndex = 0; // Loop back to beginning
        }
        
        const question = this.currentQuestions[this.studyIndex];
        const category = this.determineCategory(question);
        
        // Update study question info
        document.getElementById('study-current').textContent = this.studyIndex + 1;
        document.getElementById('study-total').textContent = this.currentQuestions.length;
        document.getElementById('study-category').textContent = category;
        document.getElementById('study-question-text').textContent = question.question;
        
        // Display options with correct answer highlighted
        const studyOptions = document.getElementById('study-options');
        studyOptions.innerHTML = '';
        
        question.options.forEach((option, index) => {
            const optionElement = document.createElement('div');
            const isCorrect = question.answer === String.fromCharCode(65 + index);
            optionElement.className = `study-option ${isCorrect ? 'correct' : ''}`;
            
            const letter = String.fromCharCode(65 + index);
            optionElement.innerHTML = `
                <div class="option-letter">${letter}</div>
                <div class="option-text">${option}</div>
                ${isCorrect ? '<i class="fas fa-check-circle" style="color: #27ae60; margin-left: auto;"></i>' : ''}
            `;
            
            studyOptions.appendChild(optionElement);
        });
        
        // Add explanation
        this.addExplanation(question);
    }
    
    addExplanation(question) {
        const explanations = {
            1: "Food safety is crucial for vulnerable groups including children, elderly, and immunocompromised individuals as they are more susceptible to foodborne illnesses.",
            2: "Ready-to-eat food should be stored on top, vegetables in middle, and raw meat on bottom to prevent cross-contamination from drips.",
            3: "Blast chillers rapidly cool food to prevent bacterial growth in the danger zone (5°C to 60°C).",
            4: "Store chilled food first (most perishable), then frozen, then dry food to maintain proper temperature control.",
            5: "Physical hazards include any foreign objects that can cause harm, such as broken glass, hair, or pests.",
            // Add more explanations as needed...
        };
        
        const explanationText = explanations[question.id] || 
            `The correct answer is ${question.answer}. This follows Pizza Hut's standard operating procedures and food safety guidelines.`;
        
        document.getElementById('explanation-text').textContent = explanationText;
    }
    
    previousStudyQuestion() {
        if (this.studyIndex > 0) {
            this.studyIndex--;
            this.displayStudyQuestion();
        }
    }
    
    nextStudyQuestion() {
        this.studyIndex++;
        this.displayStudyQuestion();
    }
    
    retakeQuiz() {
        this.startQuiz(this.currentMode);
    }
    
    updateStats() {
        document.getElementById('streak').textContent = this.streak;
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
    }
    
    saveProgress() {
        const progress = {
            totalScore: this.totalScore,
            level: this.level,
            categoryProgress: this.categoryProgress,
            achievements: this.achievements
        };
        
        localStorage.setItem('pizzaHutQuizProgress', JSON.stringify(progress));
    }
    
    loadProgress() {
        const saved = localStorage.getItem('pizzaHutQuizProgress');
        if (saved) {
            const progress = JSON.parse(saved);
            this.totalScore = progress.totalScore || 0;
            this.level = progress.level || 1;
            this.categoryProgress = progress.categoryProgress || this.categoryProgress;
            this.achievements = progress.achievements || [];
            
            // Ensure all categories are properly initialized
            this.initializeCategoryProgress();
            
            // Merge saved progress with initialized progress
            if (progress.categoryProgress) {
                Object.assign(this.categoryProgress, progress.categoryProgress);
            }
        }
    }
}

// Initialize the quiz when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.quiz = new PizzaHutQuiz();
    
    // Global functions for HTML onclick handlers
    window.startQuiz = (mode) => quiz.startQuiz(mode);
    window.selectCategory = (category) => quiz.selectCategory(category);
    window.showScreen = (screenId) => quiz.showScreen(screenId);
    window.selectAnswer = (index) => quiz.selectAnswer(index);
    window.skipQuestion = () => quiz.skipQuestion();
    window.nextQuestion = () => quiz.nextQuestion();
    window.retakeQuiz = () => quiz.retakeQuiz();
    window.previousStudyQuestion = () => quiz.previousStudyQuestion();
    window.nextStudyQuestion = () => quiz.nextStudyQuestion();
});
