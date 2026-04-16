const CreatorManager = {
    creators: [],
    allNiches: [],
    allPlatforms: [],
    activeNiches: [],
    activePlatforms: [],
    searchQuery: '',
    sortBy: '',
    dataIssues: {},

    async init() {
        await this.loadFilterOptions();
        this.bindEvents();
    },

    async loadFilterOptions() {
        try {
            const [nichesRes, platformsRes] = await Promise.all([
                API.getNiches(),
                API.getPlatforms()
            ]);
            this.allNiches = nichesRes.niches;
            this.allPlatforms = platformsRes.platforms;
            this.renderFilterChips();
        } catch (e) {
            console.error('Failed to load filter options');
        }
    },

    bindEvents() {
        document.getElementById('search-input').addEventListener('input', (e) => {
            this.searchQuery = e.target.value;
            this.applyFilters();
        });

        document.getElementById('sort-select').addEventListener('change', (e) => {
            this.sortBy = e.target.value;
            this.applyFilters();
        });

        document.getElementById('btn-clear-filters').addEventListener('click', () => {
            this.clearFilters();
        });
    },

    renderFilterChips() {
        const nicheChips = document.getElementById('niche-chips');
        nicheChips.innerHTML = this.allNiches.map(n => `
            <div class="chip" data-value="${n}" onclick="CreatorManager.toggleNicheFilter('${n}', this)">${n}</div>
        `).join('');

        const platformChips = document.getElementById('platform-chips');
        platformChips.innerHTML = this.allPlatforms.map(p => `
            <div class="chip" data-value="${p}" onclick="CreatorManager.togglePlatformFilter('${p}', this)">${p}</div>
        `).join('');
    },

    toggleNicheFilter(niche, el) {
        if (this.activeNiches.includes(niche)) {
            this.activeNiches = this.activeNiches.filter(n => n !== niche);
            el.classList.remove('active');
        } else {
            this.activeNiches.push(niche);
            el.classList.add('active');
        }
        this.applyFilters();
    },

    togglePlatformFilter(platform, el) {
        if (this.activePlatforms.includes(platform)) {
            this.activePlatforms = this.activePlatforms.filter(p => p !== platform);
            el.classList.remove('active');
        } else {
            this.activePlatforms.push(platform);
            el.classList.add('active');
        }
        this.applyFilters();
    },

    clearFilters() {
        this.activeNiches = [];
        this.activePlatforms = [];
        this.searchQuery = '';
        this.sortBy = '';
        document.getElementById('search-input').value = '';
        document.getElementById('sort-select').value = '';
        document.querySelectorAll('.filter-chips .chip').forEach(c => c.classList.remove('active'));

        if (CampaignManager.activeCampaign) {
            this.loadCreators(CampaignManager.activeCampaign.niches);
        } else {
            this.loadCreators();
        }
    },

    async loadCreators(defaultNiches = null) {
        this.showLoading(true);

        try {
            const params = {};

            if (defaultNiches && this.activeNiches.length === 0) {
                params.niches = defaultNiches.join(',');

                this.activeNiches = [...defaultNiches];
                document.querySelectorAll('#niche-chips .chip').forEach(c => {
                    if (defaultNiches.includes(c.dataset.value)) {
                        c.classList.add('active');
                    } else {
                        c.classList.remove('active');
                    }
                });
            } else if (this.activeNiches.length > 0) {
                params.niches = this.activeNiches.join(',');
            }

            if (this.activePlatforms.length > 0) {
                params.platforms = this.activePlatforms.join(',');
            }

            if (this.searchQuery) {
                params.search = this.searchQuery;
            }

            if (this.sortBy) {
                params.sort_by = this.sortBy;
                params.sort_order = 'desc';
            }

            const data = await API.getCreators(params);
            this.creators = data.creators;
            this.renderCreators();
            this.showLoading(false);
        } catch (e) {
            this.showLoading(false);
            App.toast('Failed to load creators', 'error');
        }
    },

    async applyFilters() {
        const params = {};
        if (this.activeNiches.length > 0) params.niches = this.activeNiches.join(',');
        if (this.activePlatforms.length > 0) params.platforms = this.activePlatforms.join(',');
        if (this.searchQuery) params.search = this.searchQuery;
        if (this.sortBy) {
            params.sort_by = this.sortBy;
            params.sort_order = 'desc';
        }

        try {
            const data = await API.getCreators(params);
            this.creators = data.creators;
            this.renderCreators();
        } catch (e) {
            App.toast('Failed to filter creators', 'error');
        }
    },

    renderCreators() {
        const grid = document.getElementById('creators-grid');
        const campaign = CampaignManager.activeCampaign;

        if (this.creators.length === 0) {
            grid.innerHTML = `
                <div style="grid-column:1/-1;text-align:center;padding:60px 20px;color:var(--text-muted)">
                    <p style="font-size:1.1rem;margin-bottom:8px">No creators found</p>
                    <p style="font-size:0.85rem">Try adjusting your filters</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = this.creators.map((c, index) => {
            let decision = 'none';
            if (campaign) {
                const decisions = campaign.decisions || {};
                if ((decisions.shortlisted || []).includes(c.id)) decision = 'shortlisted';
                else if ((decisions.backup || []).includes(c.id)) decision = 'backup';
                else if ((decisions.rejected || []).includes(c.id)) decision = 'rejected';
            }

            const initials = c.name.split(' ').map(w => w[0]).join('').slice(0, 2);
            const followers = this.formatNumber(c.followers);
            const views = this.formatNumber(c.avg_views);
            const niches = Array.isArray(c.niche) ? c.niche : (c.niche || '').split(';');
            const issues = this.dataIssues[c.id];

            let score = null;
            if (campaign) {
                score = this.computeScore(c, campaign.niches);
            }

            const avatarColors = [
                '#6C5CE7', '#00B894', '#E17055', '#0984E3',
                '#D63031', '#FDCB6E', '#A29BFE', '#55EFC4',
                '#E84393', '#74B9FF', '#FAB1A0', '#81ECEC'
            ];
            const colorIdx = c.id % avatarColors.length;

            return `
                <div class="creator-card ${decision !== 'none' ? decision : ''}"
                     data-id="${c.id}"
                     style="animation-delay: ${index * 0.03}s">
                    ${issues ? `<div class="data-issue-badge" title="${issues.join(', ')}">!</div>` : ''}
                    <div class="creator-card-header">
                        <div class="creator-avatar" style="background:linear-gradient(135deg, ${avatarColors[colorIdx]}, ${avatarColors[(colorIdx + 3) % avatarColors.length]})">
                            ${initials}
                        </div>
                        <div class="creator-info">
                            <div class="creator-name">${c.name}</div>
                            <div class="creator-platform">${c.platform}</div>
                        </div>
                        ${score !== null ? `<div class="creator-score-badge">${score}pts</div>` : ''}
                    </div>
                    <div class="creator-niches">
                        ${niches.map(n => `<span class="niche-tag">${n.trim()}</span>`).join('')}
                    </div>
                    <div class="creator-stats">
                        <div class="creator-stat">
                            <span class="creator-stat-value">${followers}</span>
                            <span class="creator-stat-label">Followers</span>
                        </div>
                        <div class="creator-stat">
                            <span class="creator-stat-value">${c.engagement_rate}%</span>
                            <span class="creator-stat-label">Engagement</span>
                        </div>
                        <div class="creator-stat">
                            <span class="creator-stat-value">${views}</span>
                            <span class="creator-stat-label">Avg Views</span>
                        </div>
                    </div>
                    <div class="creator-meta">
                        <span>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                            ${c.location || 'N/A'}
                        </span>
                        ${c.email ? `<span>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                            ✓
                        </span>` : `<span style="color:var(--warning)">✉ Missing</span>`}
                    </div>
                    ${campaign ? `
                    <div class="creator-actions">
                        <button class="btn-decision btn-shortlist ${decision === 'shortlisted' ? 'active' : ''}"
                                onclick="DecisionManager.setDecision(${c.id}, 'shortlisted', this)">
                            ✓ Shortlist
                        </button>
                        <button class="btn-decision btn-backup ${decision === 'backup' ? 'active' : ''}"
                                onclick="DecisionManager.setDecision(${c.id}, 'backup', this)">
                            ◆ Backup
                        </button>
                        <button class="btn-decision btn-reject ${decision === 'rejected' ? 'active' : ''}"
                                onclick="DecisionManager.setDecision(${c.id}, 'rejected', this)">
                            ✕ Reject
                        </button>
                    </div>
                    ` : ''}
                </div>
            `;
        }).join('');
    },

    computeScore(creator, campaignNiches) {
        const niches = Array.isArray(creator.niche) ? creator.niche : (creator.niche || '').split(';');
        const nicheMatch = niches.filter(n =>
            campaignNiches.map(cn => cn.toLowerCase()).includes(n.trim().toLowerCase())
        ).length;
        const nicheScore = Math.min(nicheMatch / Math.max(campaignNiches.length, 1), 1.0) * 40;

        let followerScore = 10;
        if (creator.followers >= 1000000) followerScore = 30;
        else if (creator.followers >= 500000) followerScore = 25;
        else if (creator.followers >= 100000) followerScore = 20;
        else if (creator.followers >= 50000) followerScore = 15;

        const engagementScore = Math.min(creator.engagement_rate / 7.0, 1.0) * 30;
        return Math.round(nicheScore + followerScore + engagementScore);
    },

    formatNumber(num) {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
        return num.toString();
    },

    showLoading(show) {
        const loading = document.getElementById('creators-loading');
        const grid = document.getElementById('creators-grid');
        if (show) {
            loading.style.display = 'block';
            grid.style.display = 'none';
        } else {
            loading.style.display = 'none';
            grid.style.display = 'grid';
        }
    },

    setDataIssues(issues) {
        this.dataIssues = {};
        issues.forEach(item => {
            this.dataIssues[item.creator_id] = item.issues;
        });
        this.renderCreators();
    }
};
