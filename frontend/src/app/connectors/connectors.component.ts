import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
    IonContent, IonButton, IonIcon,
    IonLabel, IonList, IonItem, IonAvatar, IonFab, IonFabButton,
    IonBadge, IonHeader, IonToolbar, IonButtons,
    IonSearchbar, IonSegment, IonSegmentButton, IonSelect, IonSelectOption,
    IonModal, IonTitle, IonAccordion, IonAccordionGroup, IonRefresher, IonRefresherContent,
    IonSpinner, IonSkeletonText
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { filterCircleOutline, locationOutline, chevronForwardOutline, add, personAddOutline, businessOutline, chevronDownOutline, arrowForwardOutline, personCircleOutline, peopleOutline, callOutline, createOutline, closeOutline, syncOutline, checkmarkOutline, searchOutline, closeCircle, chevronUpOutline, funnelOutline, personOutline, swapHorizontalOutline, ribbonOutline, mailOutline, gitBranchOutline } from 'ionicons/icons';
import { Preferences } from '@capacitor/preferences';
import { CommonService } from '../services/common.service';
import { ConnectorService } from '../services/connector.service';
import { TeamService } from '../services/team.service';
import { forkJoin, of, Subscription } from 'rxjs';

@Component({
    selector: 'app-connectors',
    templateUrl: './connectors.component.html',
    styleUrls: ['./connectors.component.scss'],
    standalone: true,
    imports: [IonContent, IonHeader, IonToolbar, IonFab, IonFabButton, IonButtons, IonButton, IonIcon, CommonModule, FormsModule,
        IonBadge, IonLabel, IonSearchbar, IonList, IonItem, IonAvatar, IonSegment, IonSegmentButton, IonSelect, IonSelectOption,
        IonModal, IonTitle, IonAccordion, IonAccordionGroup, IonRefresher, IonRefresherContent, IonSpinner, IonSkeletonText
    ]
})
export class ConnectorsComponent implements OnDestroy {

    segmentValue: string = 'self';
    currentUserRole: string = 'Employee';
    selectedTeamMember: string = 'all';
    tempSelectedTeamMember: string = 'all';
    isFilterOpen: boolean = false;
    savedPathIds: string[] = [];

    isReassignModalOpen: boolean = false;
    selectedConnectorForReassign: any = null;
    selectedEmployeeForReassign: string | null = null;
    searchReassignEmployeeQuery: string = '';

    isPreviewModalOpen: boolean = false;
    selectedConnectorForPreview: any = null;

    canDismiss = async (data?: any, role?: string) => {
        return role !== 'gesture';
    };

    activeSearchField: 'teamMember' | null = null;
    searchTeamMemberQuery: string = '';

    get isUserAdmin() { return this.currentUserRole === 'Admin'; }
    get isUserMember() { return this.currentUserRole !== 'Admin'; }

    employees: any[] = [];
    myConnectorsTree: any[] = [];
    teamTree: any[] = [];

    displayedTree: any[] = [];
    userName: string = '';
    navigationPath: any[] = [];
    searchTerm: string = '';

    get currentNodes(): any[] {
        let nodes = [];
        if (this.navigationPath.length === 0) {
            nodes = this.displayedTree;
        } else {
            const lastNode = this.navigationPath[this.navigationPath.length - 1];
            nodes = lastNode.children || [];
        }

        if (this.searchTerm && this.searchTerm.trim() !== '') {
            const term = this.searchTerm.toLowerCase();
            return nodes.filter((n: any) =>
                (n.name && n.name.toLowerCase().includes(term))
            );
        }

        return nodes;
    }

    private routerSubscription: Subscription | null = null;

    constructor(
        private teamService: TeamService,
        private connectorService: ConnectorService,
        private router: Router,
        public common: CommonService
    ) {
        addIcons({ filterCircleOutline, locationOutline, chevronForwardOutline, add, personAddOutline, businessOutline, chevronDownOutline, arrowForwardOutline, personCircleOutline, peopleOutline, callOutline, createOutline, closeOutline, syncOutline, checkmarkOutline, searchOutline, closeCircle, chevronUpOutline, funnelOutline, personOutline, swapHorizontalOutline, ribbonOutline, mailOutline, gitBranchOutline });

        // Listen for tab entries/returns to force a data reload
        this.routerSubscription = this.router.events.subscribe((event) => {
            if (event instanceof NavigationEnd && event.urlAfterRedirects.includes('/connectors')) {
                this.resetValues();
                this.loadData();
            }
        });
    }

    ngOnDestroy() {
        if (this.routerSubscription) {
            this.routerSubscription.unsubscribe();
        }
    }

    async loadData() {
        const { value: role } = await Preferences.get({ key: 'userRole' });
        this.currentUserRole = role || 'Admin';
        const { value: name } = await Preferences.get({ key: 'userName' });
        if (name) this.userName = name;

        // Check if we came back from lead-list specifically
        const { value: returnedFromLeadList } = await Preferences.get({ key: 'fromConnectorsToLeadList' });

        if (returnedFromLeadList === 'true') {
            // Restore segment and team member filter
            const { value: savedSegment } = await Preferences.get({ key: 'connector_segment' });
            if (savedSegment) this.segmentValue = savedSegment;

            const { value: savedMember } = await Preferences.get({ key: 'connector_team_member' });
            if (savedMember) {
                this.selectedTeamMember = savedMember;
                this.tempSelectedTeamMember = savedMember;
            }

            const { value: savedPath } = await Preferences.get({ key: 'connector_nav_path' });
            this.savedPathIds = savedPath ? JSON.parse(savedPath) : [];

            // Clear the flag so that subsequent entries from other pages/tabs reset
            await Preferences.remove({ key: 'fromConnectorsToLeadList' });
        } else {
            // Clear any saved view state so that fresh entries start clean
            await Preferences.remove({ key: 'connector_segment' });
            await Preferences.remove({ key: 'connector_team_member' });
            await Preferences.remove({ key: 'connector_nav_path' });
            this.savedPathIds = [];
        }

        const { value: userId } = await Preferences.get({ key: 'userId' });
        if (userId) this.getConnectors(userId);
    }

    resetValues() {
        this.segmentValue = 'self';
        this.currentUserRole = 'Employee';
        this.selectedTeamMember = 'all';
        this.isFilterOpen = false;
        this.employees = [];
        this.myConnectorsTree = [];
        this.teamTree = [];
        this.displayedTree = [];
        this.userName = '';
        this.navigationPath = [];
        this.searchTerm = '';
        this.savedPathIds = [];
    }

    async getConnectors(userId: string, event?: any) {
        if (!event) await this.common.showLoading('Fetching connectors...');
        forkJoin({
            team: this.currentUserRole === 'Admin' ? this.teamService.getTeamMembers() : of({ success: true, data: [] }),
            connectors: this.connectorService.getConnectors()
        }).subscribe({
            next: (results) => {
                this.common.hideLoading();
                if (event) event.target.complete();
                const teamRes = results.team;
                const connectorRes = results.connectors;

                if (teamRes.success && connectorRes.success) {
                    const allConnectors = connectorRes.data;
                    this.common.showLoading('Fetching connectors...')
                    // 1. Build My Connectors Tree (Starting from logged-in user)
                    this.myConnectorsTree = this.buildConnectorTree(allConnectors, userId);

                    // 2. Build Team Tree (Filtered by active employees)
                    if (this.currentUserRole === 'Admin') {
                        this.employees = teamRes.data
                            .filter((member: any) => member.active && member.role === 'EMPLOYEE')
                            .map((member: any) => {
                                // Find connectors referred by this employee and build their trees
                                const employeeConnectors = this.buildConnectorTree(allConnectors, member.id);

                                return {
                                    id: member.id,
                                    name: member.name,
                                    designation: member.designation || 'Employee',
                                    location: member.location || '',
                                    mobile: member.mobile || '',
                                    leads: member.totalLeads || 0,
                                    children: employeeConnectors,
                                    isEmployee: true
                                };
                            });

                        this.teamTree = this.employees;
                        console.log('Mapped Active Employees with Children:', this.teamTree);
                    }
                    this.filterConnectors(true);
                    if (this.savedPathIds && this.savedPathIds.length > 0) {
                        this.restoreNavigationPath(this.savedPathIds);
                    }
                    this.common.hideLoading();
                }
            },
            error: (err) => {
                this.common.hideLoading();
                if (event) event.target.complete();
                console.error('Error loading connector data:', err);
            }
        });
    }

    async handleRefresh(event: any) {
        const userId = await this.common.getStorage('userId');
        this.getConnectors(userId, event);
    }

    buildConnectorTree(flatList: any[], startId: string | null): any[] {
        if (!flatList || !flatList.length) return [];

        const childrenMap = new Map<string, any[]>();
        flatList.forEach(item => {
            const parentId = item.referredBy || 'root';
            if (!childrenMap.has(parentId)) {
                childrenMap.set(parentId, []);
            }
            childrenMap.get(parentId)?.push(item);
        });

        const build = (parentId: string): any[] => {
            return childrenMap.get(parentId) || [];
            //  children.map(item => ({
            //     id: item.id,
            //     name: item.name,
            //     designation: item.designation || 'Connector',
            //     location: item.location || '',
            //     mobile: item.mobile || '',
            //     leadCount: item.leadCount || 0,
            //     children: item.children
            // }));
        };

        return build(startId || 'root');
    }

    segmentChanged(event: any) {
        this.segmentValue = event.detail.value;
        if (this.segmentValue === 'team') {
            this.selectedTeamMember = 'all';
        }
        this.filterConnectors();
    }

    openFilter() {
        this.tempSelectedTeamMember = this.selectedTeamMember;
        this.activeSearchField = null;
        this.searchTeamMemberQuery = '';
        this.isFilterOpen = true;
    }

    closeFilter() {
        this.isFilterOpen = false;
        this.activeSearchField = null;
        this.searchTeamMemberQuery = '';
    }

    applyFilter() {
        this.selectedTeamMember = this.tempSelectedTeamMember;
        this.filterConnectors();
        this.closeFilter();
    }

    clearFilter() {
        this.tempSelectedTeamMember = 'all';
        this.applyFilter();
    }

    toggleSearchField(field: 'teamMember') {
        this.activeSearchField = this.activeSearchField === field ? null : field;
    }

    selectTeamMember(empId: string) {
        this.tempSelectedTeamMember = empId;
        this.activeSearchField = null;
        this.searchTeamMemberQuery = '';
    }

    getFilteredEmployees(query: string): any[] {
        if (!query || query.trim() === '') {
            return this.employees;
        }
        const q = query.toLowerCase().trim();
        return this.employees.filter(e => e.name && e.name.toLowerCase().includes(q));
    }

    getEmployeeName(id: string): string {
        if (id === 'all') return 'All Team Members';
        const emp = this.employees.find(e => String(e.id) === String(id));
        return emp ? emp.name : 'Unknown';
    }

    get activeFiltersCount(): number {
        let count = 0;
        if (this.selectedTeamMember !== 'all') count++;
        return count;
    }

    filterConnectors(preservePath: boolean = false) {
        if (!preservePath) {
            this.navigationPath = []; // Reset navigation when filtering
            this.saveViewState();
        }
        if (this.segmentValue === 'self') {
            this.displayedTree = [...this.myConnectorsTree];
        } else {
            // Team View
            if (this.selectedTeamMember !== 'all') {
                const emp = this.employees.find(e => e.id === this.selectedTeamMember);
                if (emp) {
                    this.displayedTree = [emp];
                } else {
                    this.displayedTree = [];
                }
            } else {
                this.displayedTree = [...this.teamTree];
            }
        }
    }

    drillDown(node: any) {
        if (node.children && node.children.length > 0) {
            this.navigationPath.push(node);
            this.saveViewState();
        }
    }

    navigateToPathIndex(index: number) {
        if (index === -1) {
            this.navigationPath = []; // Back to Root
        } else {
            this.navigationPath = this.navigationPath.slice(0, index + 1);
        }
        this.saveViewState();
    }

    async saveViewState() {
        const pathIds = this.navigationPath.map(n => n.id);
        await Preferences.set({ key: 'connector_segment', value: this.segmentValue });
        await Preferences.set({ key: 'connector_team_member', value: this.selectedTeamMember });
        await Preferences.set({ key: 'connector_nav_path', value: JSON.stringify(pathIds) });
    }

    restoreNavigationPath(pathIds: string[]) {
        const path: any[] = [];
        let currentLevel = this.displayedTree;

        for (const id of pathIds) {
            const foundNode = currentLevel.find(n => String(n.id) === String(id));
            if (foundNode) {
                path.push(foundNode);
                currentLevel = foundNode.children || [];
            } else {
                break; // stop if any node is not found/invalid
            }
        }
        this.navigationPath = path;
    }

    goToProfile() {
        this.common.setStorage('lastState', '/tabs/connectors');
        this.router.navigate(['/profile'])
    }

    async viewAllLeads(node: any) {
        this.common.setStorage('lastState', '/tabs/connectors');
        await Preferences.set({ key: 'fromConnectorsToLeadList', value: 'true' });
        this.router.navigate(['/lead-list'], { queryParams: { userId: node.id, userName: node.name } })
    }

    goToAddConnector() {
        this.router.navigate(['/add-connector'])
    }

    callConnector(node: any) {
        if (node.mobile) {
            window.location.href = `tel:${node.mobile}`;
        }
    }

    editConnector(node: any) {
        this.router.navigate(['/add-connector'], { queryParams: { id: node.id } });
    }

    openReassignModal(node: any) {
        this.selectedConnectorForReassign = node;
        this.selectedEmployeeForReassign = null;
        this.searchReassignEmployeeQuery = '';
        this.isReassignModalOpen = true;
    }

    closeReassignModal() {
        this.isReassignModalOpen = false;
        this.selectedConnectorForReassign = null;
        this.selectedEmployeeForReassign = null;
    }

    selectEmployeeForReassign(empId: string) {
        this.selectedEmployeeForReassign = empId;
    }

    async submitReassignment() {
        if (this.selectedConnectorForReassign && this.selectedEmployeeForReassign) {
            await this.common.showLoading('Reassigning connector...');
            const formData = {
                userId: this.selectedEmployeeForReassign
            };
            this.connectorService.updateConnectorReferal(this.selectedConnectorForReassign.id, formData).subscribe({
                next: (res) => {
                    this.common.hideLoading();
                    this.common.presentToast('Connector reassigned successfully', 'success');
                    this.closeReassignModal();
                    this.loadData();
                },
                error: (err) => {
                    this.common.hideLoading();
                    this.common.presentToast(err.error?.message || 'Failed to reassign connector', 'danger');
                    console.error('Error reassigning connector:', err);
                }
            });
        }
    }

    openPreviewModal(node: any) {
        this.selectedConnectorForPreview = node;
        this.isPreviewModalOpen = true;
    }

    closePreviewModal() {
        this.isPreviewModalOpen = false;
        this.selectedConnectorForPreview = null;
    }

}
