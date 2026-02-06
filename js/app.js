// Data is loaded globally from data.js

class App {
    constructor() {
        this.state = {
            mode: 'menu', // menu, learning, completion
            currentSet: [], // Array of letters
            currentIndex: 0,
            touchStartX: 0,
            touchEndX: 0,
            isDragging: false
        };

        this.elements = {
            header: document.getElementById('app-header'),
            menuScreen: document.getElementById('menu-screen'),
            learningScreen: document.getElementById('learning-screen'),
            completionScreen: document.getElementById('completion-screen'),
            cardContainer: document.getElementById('card-container'),
            progressBar: document.getElementById('progress-fill'),
            progressText: document.getElementById('progress-text'),
            statCount: document.getElementById('stat-count'),
            exitBtn: document.getElementById('exit-btn'),
            prevBtn: document.getElementById('prev-btn'),
            nextBtn: document.getElementById('next-btn'),
            restartBtn: document.getElementById('restart-btn')
        };

        this.init();
    }

    init() {
        this.bindEvents();
    }

    bindEvents() {
        // Mode Selection
        document.querySelectorAll('.mode-card').forEach(card => {
            card.addEventListener('click', () => {
                const mode = card.dataset.mode; // 'consonants' or 'vowels'
                this.startLearning(mode);
            });
        });

        // Navigation
        this.elements.exitBtn.addEventListener('click', () => this.showScreen('menu'));
        this.elements.restartBtn.addEventListener('click', () => this.showScreen('menu'));

        this.elements.nextBtn.addEventListener('click', () => this.nextCard());
        this.elements.prevBtn.addEventListener('click', () => this.prevCard());

        // Keyboard support
        document.addEventListener('keydown', (e) => {
            if (this.state.mode !== 'learning') return;
            if (e.key === 'ArrowRight') this.nextCard();
            if (e.key === 'ArrowLeft') this.prevCard();
        });
    }

    startLearning(type) {
        this.state.currentSet = window.alphabetData[type];
        this.state.currentIndex = 0;
        this.state.mode = 'learning';

        this.updateProgress();
        this.renderCards();
        this.showScreen('learning');
    }

    showScreen(screenName) {
        // Hide all
        this.elements.menuScreen.classList.add('hidden');
        this.elements.learningScreen.classList.add('hidden');
        this.elements.completionScreen.classList.add('hidden');
        this.elements.menuScreen.classList.remove('active');
        this.elements.learningScreen.classList.remove('active');
        this.elements.completionScreen.classList.remove('active');

        // Header visibility
        if (screenName === 'learning') {
            this.elements.header.classList.remove('hidden');
        } else {
            this.elements.header.classList.add('hidden');
        }

        // Show specific
        if (screenName === 'menu') {
            this.elements.menuScreen.classList.remove('hidden');
            this.elements.menuScreen.classList.add('active');
            this.state.mode = 'menu';
        } else if (screenName === 'learning') {
            this.elements.learningScreen.classList.remove('hidden');
            this.elements.learningScreen.classList.add('active');
        } else if (screenName === 'completion') {
            this.elements.completionScreen.classList.remove('hidden');
            this.elements.completionScreen.classList.add('active');
            this.elements.statCount.textContent = this.state.currentSet.length;
            this.state.mode = 'completion';
        }
    }

    renderCards() {
        this.elements.cardContainer.innerHTML = '';

        // We only render Current and Next card for performance/cleanliness
        // But for the stack effect, let's render them all stacked? 
        // Actually, simplest is to render just the active one and maybe the one behind it.
        // Let's render Current and Next.

        const currentCard = this.createCardElement(this.state.currentSet[this.state.currentIndex], true);
        this.elements.cardContainer.appendChild(currentCard);

        // Pre-render next card if exists
        if (this.state.currentIndex < this.state.currentSet.length - 1) {
            const nextCard = this.createCardElement(this.state.currentSet[this.state.currentIndex + 1], false);
            nextCard.classList.add('card-next');
            this.elements.cardContainer.appendChild(nextCard);
        }
    }

    createCardElement(data, isActive) {
        const div = document.createElement('div');
        div.className = 'flashcard';
        if (!isActive) div.style.zIndex = -1;

        div.innerHTML = `
            <div class="korean-char">${data.char}</div>
            <div class="romanization">${data.roman}</div>
            <div class="example">"like ${data.example}"</div>
            <button class="audio-btn" aria-label="Listen">
                <span class="audio-icon">🔊</span>
            </button>
        `;

        // Add Audio Click Handler
        const audioBtn = div.querySelector('.audio-btn');
        audioBtn.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent duplicate events if we add card click later
            this.speak(data.char);
        });

        // Prevent swipe on button
        audioBtn.addEventListener('mousedown', (e) => e.stopPropagation());
        audioBtn.addEventListener('touchstart', (e) => e.stopPropagation());

        if (isActive) {
            this.attachSwipeHandlers(div);
        }

        return div;
    }

    nextCard() {
        if (this.state.currentIndex >= this.state.currentSet.length - 1) {
            this.showScreen('completion');
            return;
        }

        const currentCard = this.elements.cardContainer.firstElementChild;
        currentCard.classList.add('card-exit-left'); // Animate out

        setTimeout(() => {
            this.state.currentIndex++;
            this.updateProgress();
            this.renderCards();
        }, 300); // Match CSS transition
    }

    prevCard() {
        if (this.state.currentIndex <= 0) return;

        // Visual logic for going back is trickier with "exit" classes. 
        // Easiest is to just re-render immediately for now.
        this.state.currentIndex--;
        this.updateProgress();
        this.renderCards();
    }

    updateProgress() {
        const total = this.state.currentSet.length;
        const current = this.state.currentIndex + 1;
        const percent = (current / total) * 100;

        this.elements.progressBar.style.width = `${percent}%`;
        this.elements.progressText.textContent = `${current}/${total}`;
    }

    // --- AUDIO LOGIC ---
    speak(text) {
        if (!('speechSynthesis' in window)) {
            alert('Sorry, your browser does not support text-to-speech.');
            return;
        }

        // Cancel any ongoing speech
        window.speechSynthesis.cancel();

        const createUtterance = () => {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'ko-KR';
            utterance.rate = 0.6; // Slower for clarity

            // Try to find a high-quality Korean voice
            // Google voices often sound more natural than default OS voices
            const voices = window.speechSynthesis.getVoices();
            console.log('Available voices:', voices.map(v => v.name)); // For debug

            const koreanVoices = voices.filter(voice => voice.lang.includes('ko') || voice.lang.includes('KR'));

            // Prioritize Google, then others
            const bestVoice = koreanVoices.find(v => v.name.includes('Google')) || koreanVoices[0];

            if (bestVoice) {
                utterance.voice = bestVoice;
            }
            return utterance;
        };

        // Play twice with a small pause
        const u1 = createUtterance();
        const u2 = createUtterance();

        window.speechSynthesis.speak(u1);

        // Add a silent pause? 
        // SpeechSynthesis usually queues, but sometimes runs together.
        // A hack for pause is to speak a space or period with a slow rate, or just rely on queue.
        // Let's rely on queue but maybe add a slight delay in between if needed.
        // Actually, just queuing u2 after u1 works fine in most browsers.

        // To make it distinct, let's create a pause utterance
        // const pause = new SpeechSynthesisUtterance(''); 
        // pause.pause = 0.5; // Doesn't always work reliably across browsers

        // Simple approach: just queue them. The natural gap between utterances is usually sufficient.
        window.speechSynthesis.speak(u2);
    }

    // --- SWIPE LOGIC ---
    attachSwipeHandlers(card) {
        let startX = 0;
        let currentX = 0;
        let isDragging = false;

        const onTouchStart = (e) => {
            if (e.target.closest('.audio-btn')) return; // Ignore if on audio button

            startX = e.type === 'mousedown' ? e.clientX : e.touches[0].clientX;
            isDragging = true;
            card.style.transition = 'none'; // Remove transition for 1:1 movement
        };

        const onTouchMove = (e) => {
            if (!isDragging) return;
            const x = e.type === 'mousemove' ? e.clientX : e.touches[0].clientX;
            currentX = x - startX;
            const rotate = currentX * 0.05;

            card.style.transform = `translateX(${currentX}px) rotate(${rotate}deg)`;
        };

        const onTouchEnd = () => {
            if (!isDragging) return;
            isDragging = false;
            card.style.transition = 'transform 0.4s cubic-bezier(0.25, 0.8, 0.25, 1)'; // Restore transition

            // Threshold for swipe
            if (Math.abs(currentX) > 100) {
                if (currentX > 0) {
                    // Swiped Right (Previous?) - Optional logic, asking for Next only usually
                    // Let's make Right = Next (or Previous? Standard Tinder is Right=Like/Next)
                    // Let's make Left = Next (Discard), Right = Next (Keep) -> Both Next for learning
                    this.nextCard();
                } else {
                    // Swiped Left
                    this.nextCard();
                }
            } else {
                // Reset
                card.style.transform = 'translateX(0) rotate(0)';
            }
        };

        card.addEventListener('mousedown', onTouchStart);
        window.addEventListener('mousemove', onTouchMove);
        window.addEventListener('mouseup', onTouchEnd);

        card.addEventListener('touchstart', onTouchStart);
        window.addEventListener('touchmove', onTouchMove);
        window.addEventListener('touchend', onTouchEnd);
    }
}

// Start App
new App();
