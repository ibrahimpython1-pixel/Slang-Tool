// Global variables
let currentSlangData = null;
let currentFilter = 'all';

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    console.log('Script loaded successfully!');
    loadTrendingSlang();
    
    // Enter key support for search
    const slangInput = document.getElementById('slangInput');
    if (slangInput) {
        slangInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchSlang();
            }
        });
    }
    
    // Enter key support for sentence
    const sentenceInput = document.getElementById('sentenceInput');
    if (sentenceInput) {
        sentenceInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter' && e.ctrlKey) {
                explainSentence();
            }
        });
    }
});

// Search slang function
window.searchSlang = async function() {
    const query = document.getElementById('slangInput').value.trim();
    
    if (!query) {
        showNotification('Please enter a slang term!', 'warning');
        return;
    }
    
    // Show loading
    const searchBtn = document.getElementById('searchBtn');
    searchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Searching...';
    searchBtn.disabled = true;
    
    try {
        const response = await fetch('/api/search', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ query: query })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            currentSlangData = data;
            displayResults(data);
       } else {
    var container = document.getElementById('resultsContainer');
    container.style.display = 'block';
    container.innerHTML = `
        <div class="error-card">
            <div class="error-icon">
                <i class="fas fa-exclamation-circle"></i>
            </div>
            <h3>The entered slang is wrong</h3>
            <p class="error-message"><strong>"${query}"</strong> was not found in our database.</p>
            <div class="suggestions-box">
                <h4><i class="fas fa-lightbulb"></i> Suggestions:</h4>
                <ul>
                    <li>Check the spelling and try again</li>
                    <li>Use uppercase letters (e.g., PMO not pmo)</li>
                    <li>Try popular terms like PMO, WYLL, TS</li>
                </ul>
            </div>
            <button class="try-again-btn" onclick="document.getElementById('resultsContainer').style.display='none'; document.getElementById('slangInput').value=''; document.getElementById('slangInput').focus();">
                <i class="fas fa-redo"></i> Try Another Search
            </button>
        </div>
    `;
    container.scrollIntoView({ behavior: 'smooth' });
}
    } catch (error) {
        showNotification('Error connecting to server! Make sure Flask is running', 'error');
        console.error('Error:', error);
    } finally {
        searchBtn.innerHTML = '<i class="fas fa-search"></i> Search Meaning';
        searchBtn.disabled = false;
    }
};

// Display results
window.displayResults = function(data) {
    const container = document.getElementById('resultsContainer');
    container.style.display = 'block';
    
    // If multiple matches found
    if (data.matches) {
        let html = '<div class="result-header"><h3><i class="fas fa-list"></i> Multiple matches found for "' + data.term + '"</h3></div>';
        
        for (const [term, termData] of Object.entries(data.matches)) {
            html += createSlangCard(term, termData);
        }
        
        container.innerHTML = html;
    } else {
        // Single result
        let html = '<div class="result-header"><h3><i class="fas fa-check-circle"></i> Results for: <span class="highlight">' + data.term + '</span></h3><span class="meaning-count">' + data.meanings.length + ' meaning(s) found</span></div>';
        
        html += createSlangCard(data.term, data);
        container.innerHTML = html;
    }
    
    // Scroll to results
    container.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

// Create slang card HTML
window.createSlangCard = function(term, data) {
    let html = '';
    
    data.meanings.forEach((meaning, index) => {
        if (currentFilter !== 'all' && !meaning.platforms.includes(currentFilter)) {
            return;
        }
        
        const toneColors = {
            'friendly': '#4CAF50',
            'funny': '#FF9800',
            'aggressive': '#F44336',
            'offensive': '#D32F2F',
            'professional': '#2196F3',
            'romantic': '#E91E63',
            'neutral': '#9E9E9E'
        };
        
        const toneEmojis = {
            'friendly': '🤝',
            'funny': '😂',
            'aggressive': '😤',
            'offensive': '⚠️',
            'professional': '💼',
            'romantic': '💕',
            'neutral': '😐'
        };
        
        html += `
        <div class="meaning-card" data-platforms="${meaning.platforms.join(',')}">
            <div class="meaning-header">
                <div class="meaning-title">
                    <span class="meaning-number">#${index + 1}</span>
                    <h4>${meaning.meaning}</h4>
                </div>
                <span class="tone-badge" style="background: ${toneColors[meaning.tone]}20; color: ${toneColors[meaning.tone]}; border: 1px solid ${toneColors[meaning.tone]}40;">
                    ${toneEmojis[meaning.tone]} ${meaning.tone.charAt(0).toUpperCase() + meaning.tone.slice(1)}
                </span>
            </div>
            
            <div class="meaning-body">
                <div class="context-box">
                    <i class="fas fa-info-circle"></i>
                    <p><strong>Context:</strong> ${meaning.context}</p>
                </div>
                
                <div class="example-box">
                    <i class="fas fa-quote-left"></i>
                    <p><strong>Example:</strong> "${meaning.example}"</p>
                </div>
                
                <div class="platform-tags">
                    <i class="fas fa-hashtag"></i>
                    ${meaning.platforms.map(p => `<span class="platform-tag">${p}</span>`).join('')}
                </div>
            </div>
            
            <div class="gender-context">
                <div class="from-girl">
                    <i class="fas fa-female"></i>
                    <strong>From a Girl:</strong>
                    <p>${meaning.from_girl}</p>
                </div>
                <div class="from-guy">
                    <i class="fas fa-male"></i>
                    <strong>From a Guy:</strong>
                    <p>${meaning.from_guy}</p>
                </div>
            </div>
        </div>`;
    });
    
    return html;
};

// Quick search function
window.quickSearch = function(term) {
    document.getElementById('slangInput').value = term;
    searchSlang();
};

// Explain sentence function
window.explainSentence = async function() {
    const sentence = document.getElementById('sentenceInput').value.trim();
    
    if (!sentence) {
        showNotification('Please enter a sentence!', 'warning');
        return;
    }
    
    const resultContainer = document.getElementById('sentenceResult');
    resultContainer.style.display = 'block';
    resultContainer.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Analyzing sentence...</div>';
    
    try {
        const response = await fetch('/api/explain-sentence', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ sentence: sentence })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            displaySentenceAnalysis(data);
        } else {
            resultContainer.innerHTML = '<div class="error-message">' + data.error + '</div>';
        }
    } catch (error) {
        resultContainer.innerHTML = '<div class="error-message">Error analyzing sentence!</div>';
        console.error('Error:', error);
    }
};

// Display sentence analysis
window.displaySentenceAnalysis = function(data) {
    const container = document.getElementById('sentenceResult');
    
    let html = '<div class="analysis-card">';
    html += '<div class="analysis-section"><h4><i class="fas fa-file-alt"></i> Original Sentence</h4><p class="original-text">' + data.original + '</p></div>';
    html += '<div class="analysis-section"><h4><i class="fas fa-language"></i> Simplified Translation</h4><p class="translated-text">' + data.translation + '</p></div>';
    html += '<div class="analysis-section"><h4><i class="fas fa-smile"></i> Emotional Tone</h4><span class="tone-display">' + data.tone.primary.toUpperCase() + '</span><span class="confidence">Confidence: ' + data.tone.confidence + '</span></div>';
    html += '<div class="analysis-section"><h4><i class="fas fa-comment-dots"></i> Context Explanation</h4><p>' + data.context_explanation + '</p></div>';
    
    if (data.slangs_found.length > 0) {
        html += '<div class="analysis-section"><h4><i class="fas fa-search"></i> Slang Terms Found</h4><div class="found-slangs">';
        
        data.slangs_found.forEach(slang => {
            html += '<div class="found-slang-item"><strong>' + slang.term + '</strong><span>→ ' + slang.meanings[0].meaning + '</span></div>';
        });
        
        html += '</div></div>';
    }
    
    html += '</div>';
    container.innerHTML = html;
    container.scrollIntoView({ behavior: 'smooth' });
};

// Filter by platform
window.filterByPlatform = function(platform) {
    currentFilter = platform;
    
    // Update active tab
    document.querySelectorAll('.platform-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Set active on clicked tab
    event.target.classList.add('active');
    
    if (currentSlangData) {
        displayResults(currentSlangData);
    }
};

// Load trending slang
window.loadTrendingSlang = async function() {
    try {
        const response = await fetch('/api/trending');
        const data = await response.json();
        
        const container = document.getElementById('trendingContainer');
        let html = '';
        
        data.trending.forEach(item => {
            html += `
            <div class="trending-card" onclick="quickSearch('${item.term}')">
                <div class="trending-rank">
                    <i class="fas fa-fire"></i>
                    <span>${item.hits.toLocaleString()}+ searches</span>
                </div>
                <h4>${item.term}</h4>
                <span class="trending-category">${item.category}</span>
            </div>`;
        });
        
        container.innerHTML = html;
    } catch (error) {
        console.error('Error loading trending:', error);
        document.getElementById('trendingContainer').innerHTML = '<div class="error-message">Failed to load trending terms</div>';
    }
};

// Add new slang
window.addNewSlang = async function(event) {
    event.preventDefault();
    
    const term = document.getElementById('newTerm').value.trim();
    const meaning = document.getElementById('newMeaning').value.trim();
    const context = document.getElementById('newContext').value.trim();
    const tone = document.getElementById('newTone').value;
    const example = document.getElementById('newExample').value.trim();
    const fromGirl = document.getElementById('newFromGirl').value.trim();
    const fromGuy = document.getElementById('newFromGuy').value.trim();
    
    if (!term || !meaning) {
        showNotification('Term and Meaning are required!', 'warning');
        return;
    }
    
    const platforms = [];
    document.querySelectorAll('.platform-checkbox:checked').forEach(cb => {
        platforms.push(cb.value);
    });
    
    try {
        const response = await fetch('/api/add-slang', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                term: term,
                meaning: meaning,
                context: context,
                tone: tone,
                platforms: platforms,
                example: example,
                from_girl: fromGirl,
                from_guy: fromGuy
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('Slang added successfully! 🎉', 'success');
            document.getElementById('addSlangForm').reset();
        } else {
            showNotification(data.error, 'error');
        }
    } catch (error) {
        showNotification('Error adding slang!', 'error');
        console.error('Error:', error);
    }
};

// Show notification
window.showNotification = function(message, type) {
    const notification = document.createElement('div');
    notification.className = 'notification notification-' + type;
    
    let icon = 'fa-check-circle';
    if (type === 'error') icon = 'fa-times-circle';
    else if (type === 'warning') icon = 'fa-exclamation-triangle';
    
    notification.innerHTML = '<i class="fas ' + icon + '"></i><span>' + message + '</span>';
    
    document.body.appendChild(notification);
    
    setTimeout(() => notification.classList.add('show'), 100);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
};

console.log('✅ Slang Tool Script Loaded Successfully!');

