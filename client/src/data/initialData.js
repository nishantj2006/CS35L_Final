export const INITIAL_USERS = [
  {
    email: 'joebruin@g.ucla.edu',
    name: 'Joe Bruin',
    skillLevel: 'Intermediate',
    preferredCourt: 'John Wooden Center',
    avatar: '🐻'
  },
  {
    email: 'alex.chen@g.ucla.edu',
    name: 'Alex Chen',
    skillLevel: 'Competitive / Club',
    preferredCourt: 'John Wooden Center',
    avatar: '⚡'
  },
  {
    email: 'sarah.w@ucla.edu',
    name: 'Sarah Williams',
    skillLevel: 'Intermediate',
    preferredCourt: 'Hitch Courts',
    avatar: '🎯'
  },
  {
    email: 'marcus.j@g.ucla.edu',
    name: 'Marcus Johnson',
    skillLevel: 'Competitive / Club',
    preferredCourt: 'SAC Gym',
    avatar: '🏀'
  },
  {
    email: 'jordan.lee@g.ucla.edu',
    name: 'Jordan Lee',
    skillLevel: 'Casual / Beginner',
    preferredCourt: 'Sunset Rec',
    avatar: '🔥'
  },
  {
    email: 'david.kim@ucla.edu',
    name: 'David Kim',
    skillLevel: 'Intermediate',
    preferredCourt: 'John Wooden Center',
    avatar: '🚀'
  },
  {
    email: 'elena.r@g.ucla.edu',
    name: 'Elena Rodriguez',
    skillLevel: 'Competitive / Club',
    preferredCourt: 'John Wooden Center',
    avatar: '⭐'
  }
];

export const INITIAL_MATCHES = [
  {
    id: 'match-1',
    title: 'Wooden Center Evening 5s',
    court: 'John Wooden Center - Collins Court 2',
    locationCategory: 'John Wooden Center',
    date: 'Today',
    time: '6:30 PM - 8:30 PM',
    format: '5v5 Full-court',
    maxPlayers: 10,
    skillLevel: 'Intermediate',
    notes: 'Bring both dark and light shirts. We run continuous games to 15 (1s and 2s).',
    host: {
      email: 'alex.chen@g.ucla.edu',
      name: 'Alex Chen',
      avatar: '⚡'
    },
    confirmedPlayers: [
      { email: 'alex.chen@g.ucla.edu', name: 'Alex Chen', team: 'Team A', isHost: true },
      { email: 'marcus.j@g.ucla.edu', name: 'Marcus Johnson', team: 'Team A' },
      { email: 'david.kim@ucla.edu', name: 'David Kim', team: 'Team A' },
      { email: 'sarah.w@ucla.edu', name: 'Sarah Williams', team: 'Team B' },
      { email: 'elena.r@g.ucla.edu', name: 'Elena Rodriguez', team: 'Team B' }
    ],
    waitlist: [],
    isPrivate: false,
    inviteCode: 'WOODEN5V5',
    createdAt: new Date().toISOString()
  },
  {
    id: 'match-2',
    title: 'Hitch Outdoor 3v3 Half-court Runs',
    court: 'Hitch Basketball Courts - Court 1',
    locationCategory: 'Hitch Courts',
    date: 'Today',
    time: '8:00 PM - 10:00 PM',
    format: '3v3 Half-court',
    maxPlayers: 6,
    skillLevel: 'Casual / Beginner',
    notes: 'Chill evening runs up on the hill. Under the floodlights!',
    host: {
      email: 'sarah.w@ucla.edu',
      name: 'Sarah Williams',
      avatar: '🎯'
    },
    confirmedPlayers: [
      { email: 'sarah.w@ucla.edu', name: 'Sarah Williams', team: 'Team A', isHost: true },
      { email: 'jordan.lee@g.ucla.edu', name: 'Jordan Lee', team: 'Team A' },
      { email: 'david.kim@ucla.edu', name: 'David Kim', team: 'Team A' },
      { email: 'alex.chen@g.ucla.edu', name: 'Alex Chen', team: 'Team B' },
      { email: 'marcus.j@g.ucla.edu', name: 'Marcus Johnson', team: 'Team B' },
      { email: 'elena.r@g.ucla.edu', name: 'Elena Rodriguez', team: 'Team B' }
    ],
    waitlist: [
      { email: 'sam.bruin@g.ucla.edu', name: 'Sam Bruin', position: 1, joinedAt: '12:00 PM' }
    ],
    isPrivate: false,
    inviteCode: 'HITCH3V3',
    createdAt: new Date().toISOString()
  },
  {
    id: 'match-3',
    title: 'SAC Gym Lunchtime Pickup',
    court: 'Student Activities Center (SAC Gym)',
    locationCategory: 'SAC Gym',
    date: 'Tomorrow',
    time: '12:00 PM - 1:30 PM',
    format: '5v5 Full-court',
    maxPlayers: 10,
    skillLevel: 'All Levels Welcome',
    notes: 'Quick games between lectures. Open run, win-and-stay format.',
    host: {
      email: 'marcus.j@g.ucla.edu',
      name: 'Marcus Johnson',
      avatar: '🏀'
    },
    confirmedPlayers: [
      { email: 'marcus.j@g.ucla.edu', name: 'Marcus Johnson', team: 'Team A', isHost: true },
      { email: 'jordan.lee@g.ucla.edu', name: 'Jordan Lee', team: 'Team B' }
    ],
    waitlist: [],
    isPrivate: false,
    inviteCode: 'SACRUN12',
    createdAt: new Date().toISOString()
  }
];

