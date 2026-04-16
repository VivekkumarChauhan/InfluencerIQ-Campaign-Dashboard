const App = {
    currentView: 'campaigns',

    async init() {
        await CampaignManager.init();
        await CreatorManager.init();
        await AIManager.init();
        this.bindNavigation();
        this.switchView('campaigns');
    },

    bindNavigation() {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', () => {
                const view = item.dataset.view;
                this.switchView(view);
            });
        });
    },

    switchView(viewName) {
        this.currentView = viewName;

        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        const target = document.getElementById(`view-${viewName}`);
        if (target) target.classList.add('active');

        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        const navBtn = document.querySelector(`.nav-item[data-view="${viewName}"]`);
        if (navBtn) navBtn.classList.add('active');

        if (viewName === 'creators' && !CampaignManager.activeCampaign) {
            document.getElementById('creators-view-title').textContent = 'All Creators';
            document.getElementById('creators-view-subtitle').textContent = 'Browse and filter creator profiles';
            document.getElementById('decision-summary').style.display = 'none';
            CreatorManager.loadCreators();
        }

        if (viewName === 'ai') {
            AIManager.populateCampaignSelect();
        }
    },

    toast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
