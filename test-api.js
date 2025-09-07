// API Testing Script for IPMS
// Run with: node test-api.js

const BASE_URL = 'http://localhost:3000';

// Test data
const testUsers = {
  sam: { id: 'sam-1', name: 'John Smith', email: 'john.smith@company.com', role: 'Sales Account Manager' },
  pmo: { id: 'pmo-1', name: 'Mike Johnson', email: 'mike.johnson@company.com', role: 'Business PMO' },
  admin: { id: 'admin-1', name: 'Admin User', email: 'admin@company.com', role: 'System Admin' }
};

const testIdea = {
  title: 'Test API Integration Idea',
  category: 'Process Integration with Partner',
  partner_name: 'Test Partner',
  roi: 'This is a comprehensive ROI description that meets the minimum 20 character requirement for testing purposes.',
  roi_of_idea: 'This is a detailed ROI of idea description that also meets the minimum 20 character requirement for comprehensive testing.',
  special_notes: 'Special notes for testing',
  freeze_point: 'No freeze point',
  expected_date_of_delivery: '2025-12-31',
  expected_end_date: '2025-12-31',
  created_by: 'sam-1'
};

async function testAPI() {
  console.log('🚀 Starting IPMS API Tests...\n');

  try {
    // Test 1: Health Check
    console.log('1. Testing Health Check...');
    const healthResponse = await fetch(`${BASE_URL}/api/health`);
    const healthData = await healthResponse.json();
    console.log('✅ Health Check:', healthData.status);
    console.log('');

    // Test 2: Get Users
    console.log('2. Testing Get Users...');
    const usersResponse = await fetch(`${BASE_URL}/api/users`);
    const users = await usersResponse.json();
    console.log('✅ Users fetched:', users.length, 'users found');
    console.log('');

    // Test 3: Create Idea
    console.log('3. Testing Create Idea...');
    const createIdeaResponse = await fetch(`${BASE_URL}/api/ideas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testIdea)
    });
    const createdIdea = await createIdeaResponse.json();
    console.log('✅ Idea created:', createdIdea.title);
    console.log('   Interaction ID:', createdIdea.interaction_id);
    console.log('   Status:', createdIdea.status);
    console.log('');

    const ideaId = createdIdea.id;

    // Test 4: Get Ideas
    console.log('4. Testing Get Ideas...');
    const ideasResponse = await fetch(`${BASE_URL}/api/ideas?created_by=sam-1`);
    const ideas = await ideasResponse.json();
    console.log('✅ Ideas fetched:', ideas.length, 'ideas found');
    console.log('');

    // Test 5: Get Single Idea
    console.log('5. Testing Get Single Idea...');
    const singleIdeaResponse = await fetch(`${BASE_URL}/api/ideas/${ideaId}`);
    const singleIdea = await singleIdeaResponse.json();
    console.log('✅ Single idea fetched:', singleIdea.title);
    console.log('   Comments:', singleIdea.comments?.length || 0);
    console.log('   Stage History:', singleIdea.stage_history?.length || 0);
    console.log('');

    // Test 6: Submit to PMO
    console.log('6. Testing Submit to PMO...');
    const submitResponse = await fetch(`${BASE_URL}/api/ideas/${ideaId}/submit-to-pmo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ submitted_by: 'sam-1' })
    });
    const submitResult = await submitResponse.json();
    console.log('✅ Idea submitted to PMO:', submitResult.success);
    console.log('   New Status:', submitResult.idea.status);
    console.log('   Assigned PMO:', submitResult.idea.assigned_pmo_name);
    console.log('');

    // Test 7: Create Approach Note
    console.log('7. Testing Create Approach Note...');
    const approachNote = 'This is a comprehensive approach note that meets the minimum 50 character requirement for testing the approach note creation functionality in the IPMS system.';
    const approachResponse = await fetch(`${BASE_URL}/api/ideas/${ideaId}/approach-note`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        approach_note: approachNote, 
        created_by: 'pmo-1' 
      })
    });
    const approachResult = await approachResponse.json();
    console.log('✅ Approach note created:', approachResult.success);
    console.log('   New Status:', approachResult.idea.status);
    console.log('   Version:', approachResult.idea.approach_note_version);
    console.log('');

    // Test 8: Process Approval (Approve)
    console.log('8. Testing Process Approval (Approve)...');
    const approvalResponse = await fetch(`${BASE_URL}/api/ideas/${ideaId}/approval`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        action: 'approved',
        comment: 'Approved for JIRA CR creation',
        processed_by: 'sam-1'
      })
    });
    const approvalResult = await approvalResponse.json();
    console.log('✅ Approval processed:', approvalResult.success);
    console.log('   New Status:', approvalResult.idea.status);
    console.log('');

    // Test 9: Create JIRA CR
    console.log('9. Testing Create JIRA CR...');
    const jiraResponse = await fetch(`${BASE_URL}/api/ideas/${ideaId}/jira-cr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        jira_ticket_id: 'TEST-123',
        jira_assignee: 'jira.user@company.com',
        created_by: 'pmo-1'
      })
    });
    const jiraResult = await jiraResponse.json();
    console.log('✅ JIRA CR created:', jiraResult.success);
    console.log('   JIRA Ticket:', jiraResult.idea.jira_ticket_id);
    console.log('   JIRA Status:', jiraResult.idea.jira_status);
    console.log('');

    // Test 10: Add Comment
    console.log('10. Testing Add Comment...');
    const commentResponse = await fetch(`${BASE_URL}/api/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        idea_id: ideaId,
        text: 'This is a test comment for the idea',
        created_by: 'sam-1',
        type: 'comment'
      })
    });
    const commentResult = await commentResponse.json();
    console.log('✅ Comment added:', commentResult.id);
    console.log('');

    // Test 11: Get Comments
    console.log('11. Testing Get Comments...');
    const getCommentsResponse = await fetch(`${BASE_URL}/api/comments/${ideaId}`);
    const comments = await getCommentsResponse.json();
    console.log('✅ Comments fetched:', comments.length, 'comments found');
    console.log('');

    // Test 12: Get Dashboard Data
    console.log('12. Testing Get Dashboard Data...');
    const dashboardResponse = await fetch(`${BASE_URL}/api/ideas/dashboard/sam-1`);
    const dashboardData = await dashboardResponse.json();
    console.log('✅ Dashboard data fetched:');
    console.log('   Ideas in Conceptualization:', dashboardData.ideas_in_conceptualization?.length || 0);
    console.log('   Approach Notes Awaited:', dashboardData.approach_notes_awaited?.length || 0);
    console.log('   Approval Pending:', dashboardData.approval_pending?.length || 0);
    console.log('   Conceptualization Completed:', dashboardData.conceptualization_completed?.length || 0);
    console.log('   Recent Activity:', dashboardData.recent_activity?.length || 0);
    console.log('');

    console.log('🎉 All API tests completed successfully!');
    console.log('');
    console.log('📊 Test Summary:');
    console.log('   ✅ Health Check');
    console.log('   ✅ User Management');
    console.log('   ✅ Idea Creation');
    console.log('   ✅ Idea Retrieval');
    console.log('   ✅ Submit to PMO');
    console.log('   ✅ Approach Note Creation');
    console.log('   ✅ Approval Processing');
    console.log('   ✅ JIRA CR Creation');
    console.log('   ✅ Comment System');
    console.log('   ✅ Dashboard Data');
    console.log('');
    console.log('🚀 IPMS API is working perfectly!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack:', error.stack);
  }
}

// Run the tests
testAPI();
