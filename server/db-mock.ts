// Mock database for testing when PostgreSQL is not available
export default {
  query: async (text: string, params?: any[]) => {
    console.log('Mock DB Query:', text, params);
    
    // Mock responses based on query type
    if (text.includes('SELECT * FROM ipms.users')) {
      return {
        rows: [
          {
            id: 'user-sam-tl-1',
            name: 'Ram Kumar',
            email: 'ram.kumar@company.com',
            user_id: 'RAM001',
            role: 'SAM Team Lead',
            department: 'Sales',
            is_active: true,
            created_at: new Date().toISOString()
          },
          {
            id: 'user-pmo-tl-1',
            name: 'Ayushi Sharma',
            email: 'ayushi.sharma@company.com',
            user_id: 'AYU001',
            role: 'Business PMO Team Lead',
            department: 'PMO',
            is_active: true,
            created_at: new Date().toISOString()
          },
          {
            id: 'user-sam-1',
            name: 'Archisman Chattaraji',
            email: 'archisman.chattaraji@company.com',
            user_id: 'ARC001',
            role: 'Sales Account Manager',
            department: 'Sales',
            is_active: true,
            created_at: new Date().toISOString()
          },
          {
            id: 'user-pmo-1',
            name: 'Mayur Desai',
            email: 'mayur.desai@company.com',
            user_id: 'MAY001',
            role: 'Business PMO',
            department: 'PMO',
            is_active: true,
            created_at: new Date().toISOString()
          }
        ]
      };
    }
    
    if (text.includes('SELECT * FROM ipms.ideas')) {
      return {
        rows: []
      };
    }
    
    if (text.includes('ipms.get_dashboard_data')) {
      return {
        rows: [{
          ideasInConceptualization: [],
          approachNotesAwaited: [],
          approvalPending: [],
          conceptualizationCompleted: [],
          recentActivity: []
        }]
      };
    }
    
    if (text.includes('ipms.get_team_dashboard_data')) {
      return {
        rows: [{
          team_members: [
            {
              id: 'user-sam-1',
              name: 'Archisman Chattaraji',
              email: 'archisman.chattaraji@company.com',
              role: 'Sales Account Manager',
              is_active: true,
              last_login_at: new Date().toISOString(),
              total_ideas: 0,
              conceptualization_count: 0,
              approach_notes_count: 0,
              approval_pending_count: 0,
              completed_count: 0
            }
          ],
          total_ideas: 0,
          ideas_by_status: [],
          recent_assignments: []
        }]
      };
    }
    
    // Default empty response
    return { rows: [] };
  }
};
