// Centralized list of Roles to ensure consistency across the app
const ROLES = {
    SUPER_ADMIN: 'super_admin', // You (The Platform Owner)
    ORG_ADMIN: 'org_admin',     // The Developer/Promoter
    BUSINESS_HEAD: 'business_head',
    FINANCE_HEAD: 'finance_head',
    SITE_HEAD: 'site_head',
    SALES_MANAGER: 'sales_manager',
    AGENT: 'agent',
    CHANNEL_PARTNER: 'channel_partner'
  };
  
  // Project Status
  const PROJECT_STATUS = {
    UPCOMING: 'upcoming',
    ONGOING: 'ongoing',
    COMPLETED: 'completed',
    HOLD: 'hold'
  };
  
  const LEAD_STATUS = {
    NEW: 'new',
    ATTEMPTED: 'attempted',       // Called but no answer
    CONTACTED: 'contacted',       // Spoke to client
    SITE_VISIT_SCHEDULED: 'sv_scheduled',
    SITE_VISIT_DONE: 'sv_done',
    NEGOTIATION: 'negotiation',
    BOOKED: 'booked',
    LOST: 'lost',
    JUNK: 'junk'
  };
  
  const LEAD_SOURCE = {
    FACEBOOK: 'facebook',
    GOOGLE: 'google',
    WALK_IN: 'walk_in',
    CHANNEL_PARTNER: 'channel_partner',
    REFERRAL: 'referral',
    WEBSITE: 'website'
  };

  module.exports = { ROLES, PROJECT_STATUS, LEAD_STATUS, LEAD_SOURCE };