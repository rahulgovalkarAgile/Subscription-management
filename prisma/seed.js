import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import 'dotenv/config';

const prisma = new PrismaClient();

async function seed() {
  // Find the test user
  const testUser = await prisma.user.findUnique({ where: { email: 'test@example.com' } });
  if (!testUser) {
    console.error('❌ User test@example.com not found. Please register first.');
    process.exit(1);
  }

  const userId = testUser.id;
  console.log(`\n🔑 Found user: ${testUser.email} (ID: ${userId})\n`);

  // Clear existing data for this user (clean slate)
  await prisma.employeeSubscription.deleteMany({
    where: { employee: { userId } }
  });
  await prisma.employee.deleteMany({ where: { userId } });
  await prisma.subscription.deleteMany({ where: { userId } });
  console.log('🧹 Cleared existing sample data\n');

  // --- SUBSCRIPTIONS ---
  const subscriptions = await Promise.all([
    prisma.subscription.create({
      data: {
        userId,
        name: 'Microsoft 365 Business',
        category: 'Productivity',
        cost: 950,
        totalSeats: 25,
        billing: 'Monthly',
        end: '2027-03-15'
      }
    }),
    prisma.subscription.create({
      data: {
        userId,
        name: 'Slack Pro',
        category: 'Communication',
        cost: 620,
        totalSeats: 30,
        billing: 'Monthly',
        end: '2026-12-31'
      }
    }),
    prisma.subscription.create({
      data: {
        userId,
        name: 'Jira Software Cloud',
        category: 'Project Management',
        cost: 1450,
        totalSeats: 20,
        billing: 'Annual',
        end: '2027-01-20'
      }
    }),
    prisma.subscription.create({
      data: {
        userId,
        name: 'GitHub Enterprise',
        category: 'Development',
        cost: 1680,
        totalSeats: 15,
        billing: 'Annual',
        end: '2026-11-30'
      }
    }),
    prisma.subscription.create({
      data: {
        userId,
        name: 'Figma Organization',
        category: 'Design',
        cost: 1125,
        totalSeats: 8,
        billing: 'Annual',
        end: '2027-06-01'
      }
    }),
    prisma.subscription.create({
      data: {
        userId,
        name: 'Zoom Business',
        category: 'Communication',
        cost: 825,
        totalSeats: 25,
        billing: 'Monthly',
        end: '2026-09-15'
      }
    }),
    prisma.subscription.create({
      data: {
        userId,
        name: 'AWS Cloud Services',
        category: 'Infrastructure',
        cost: 4200,
        totalSeats: 5,
        billing: 'Monthly',
        end: '2027-04-01'
      }
    }),
    prisma.subscription.create({
      data: {
        userId,
        name: 'Salesforce CRM',
        category: 'Sales',
        cost: 3500,
        totalSeats: 10,
        billing: 'Annual',
        end: '2026-05-20'
      }
    }),
    prisma.subscription.create({
      data: {
        userId,
        name: 'Adobe Creative Cloud',
        category: 'Design',
        cost: 2250,
        totalSeats: 6,
        billing: 'Annual',
        end: '2027-02-28'
      }
    }),
    prisma.subscription.create({
      data: {
        userId,
        name: 'Notion Team',
        category: 'Productivity',
        cost: 400,
        totalSeats: 20,
        billing: 'Monthly',
        end: '2026-10-01'
      }
    }),
  ]);

  console.log(`✅ Created ${subscriptions.length} subscriptions`);

  // --- EMPLOYEES ---
  const employees = await Promise.all([
    prisma.employee.create({
      data: { userId, name: 'Amit Sharma', email: 'amit.sharma@procentris.com', department: 'Engineering' }
    }),
    prisma.employee.create({
      data: { userId, name: 'Priya Patel', email: 'priya.patel@procentris.com', department: 'Engineering' }
    }),
    prisma.employee.create({
      data: { userId, name: 'Rahul Singh', email: 'rahul.singh@procentris.com', department: 'Engineering' }
    }),
    prisma.employee.create({
      data: { userId, name: 'Sneha Gupta', email: 'sneha.gupta@procentris.com', department: 'Design' }
    }),
    prisma.employee.create({
      data: { userId, name: 'Vikram Joshi', email: 'vikram.joshi@procentris.com', department: 'Design' }
    }),
    prisma.employee.create({
      data: { userId, name: 'Ananya Desai', email: 'ananya.desai@procentris.com', department: 'Product' }
    }),
    prisma.employee.create({
      data: { userId, name: 'Rohan Mehta', email: 'rohan.mehta@procentris.com', department: 'Sales' }
    }),
    prisma.employee.create({
      data: { userId, name: 'Kavita Reddy', email: 'kavita.reddy@procentris.com', department: 'Sales' }
    }),
    prisma.employee.create({
      data: { userId, name: 'Deepak Kumar', email: 'deepak.kumar@procentris.com', department: 'Marketing' }
    }),
    prisma.employee.create({
      data: { userId, name: 'Neha Verma', email: 'neha.verma@procentris.com', department: 'HR' }
    }),
    prisma.employee.create({
      data: { userId, name: 'Arjun Nair', email: 'arjun.nair@procentris.com', department: 'Engineering' }
    }),
    prisma.employee.create({
      data: { userId, name: 'Pooja Iyer', email: 'pooja.iyer@procentris.com', department: 'Finance' }
    }),
  ]);

  console.log(`✅ Created ${employees.length} employees`);

  // --- ASSIGN SUBSCRIPTIONS TO EMPLOYEES ---
  // Map by name for readability
  const subMap = {};
  subscriptions.forEach(s => subMap[s.name] = s.id);
  const empMap = {};
  employees.forEach(e => empMap[e.name] = e.id);

  const assignments = [
    // Engineering team — M365, Slack, Jira, GitHub
    [empMap['Amit Sharma'], subMap['Microsoft 365 Business']],
    [empMap['Amit Sharma'], subMap['Slack Pro']],
    [empMap['Amit Sharma'], subMap['Jira Software Cloud']],
    [empMap['Amit Sharma'], subMap['GitHub Enterprise']],

    [empMap['Priya Patel'], subMap['Microsoft 365 Business']],
    [empMap['Priya Patel'], subMap['Slack Pro']],
    [empMap['Priya Patel'], subMap['Jira Software Cloud']],
    [empMap['Priya Patel'], subMap['GitHub Enterprise']],

    [empMap['Rahul Singh'], subMap['Microsoft 365 Business']],
    [empMap['Rahul Singh'], subMap['Slack Pro']],
    [empMap['Rahul Singh'], subMap['GitHub Enterprise']],
    [empMap['Rahul Singh'], subMap['AWS Cloud Services']],

    [empMap['Arjun Nair'], subMap['Microsoft 365 Business']],
    [empMap['Arjun Nair'], subMap['Slack Pro']],
    [empMap['Arjun Nair'], subMap['Jira Software Cloud']],
    [empMap['Arjun Nair'], subMap['GitHub Enterprise']],
    [empMap['Arjun Nair'], subMap['AWS Cloud Services']],

    // Design team — M365, Slack, Figma, Adobe
    [empMap['Sneha Gupta'], subMap['Microsoft 365 Business']],
    [empMap['Sneha Gupta'], subMap['Slack Pro']],
    [empMap['Sneha Gupta'], subMap['Figma Organization']],
    [empMap['Sneha Gupta'], subMap['Adobe Creative Cloud']],

    [empMap['Vikram Joshi'], subMap['Microsoft 365 Business']],
    [empMap['Vikram Joshi'], subMap['Slack Pro']],
    [empMap['Vikram Joshi'], subMap['Figma Organization']],
    [empMap['Vikram Joshi'], subMap['Adobe Creative Cloud']],

    // Product — M365, Slack, Jira, Figma, Notion
    [empMap['Ananya Desai'], subMap['Microsoft 365 Business']],
    [empMap['Ananya Desai'], subMap['Slack Pro']],
    [empMap['Ananya Desai'], subMap['Jira Software Cloud']],
    [empMap['Ananya Desai'], subMap['Figma Organization']],
    [empMap['Ananya Desai'], subMap['Notion Team']],

    // Sales — M365, Slack, Zoom, Salesforce
    [empMap['Rohan Mehta'], subMap['Microsoft 365 Business']],
    [empMap['Rohan Mehta'], subMap['Slack Pro']],
    [empMap['Rohan Mehta'], subMap['Zoom Business']],
    [empMap['Rohan Mehta'], subMap['Salesforce CRM']],

    [empMap['Kavita Reddy'], subMap['Microsoft 365 Business']],
    [empMap['Kavita Reddy'], subMap['Slack Pro']],
    [empMap['Kavita Reddy'], subMap['Zoom Business']],
    [empMap['Kavita Reddy'], subMap['Salesforce CRM']],

    // Marketing — M365, Slack, Zoom, Adobe, Notion
    [empMap['Deepak Kumar'], subMap['Microsoft 365 Business']],
    [empMap['Deepak Kumar'], subMap['Slack Pro']],
    [empMap['Deepak Kumar'], subMap['Zoom Business']],
    [empMap['Deepak Kumar'], subMap['Adobe Creative Cloud']],
    [empMap['Deepak Kumar'], subMap['Notion Team']],

    // HR — M365, Slack, Zoom, Notion
    [empMap['Neha Verma'], subMap['Microsoft 365 Business']],
    [empMap['Neha Verma'], subMap['Slack Pro']],
    [empMap['Neha Verma'], subMap['Zoom Business']],
    [empMap['Neha Verma'], subMap['Notion Team']],

    // Finance — M365, Slack, Zoom
    [empMap['Pooja Iyer'], subMap['Microsoft 365 Business']],
    [empMap['Pooja Iyer'], subMap['Slack Pro']],
    [empMap['Pooja Iyer'], subMap['Zoom Business']],
  ];

  await prisma.employeeSubscription.createMany({
    data: assignments.map(([employeeId, subscriptionId]) => ({
      employeeId,
      subscriptionId
    }))
  });

  console.log(`✅ Created ${assignments.length} subscription assignments\n`);

  // Summary
  console.log('═══════════════════════════════════════');
  console.log('  📊 SEED DATA SUMMARY');
  console.log('═══════════════════════════════════════');
  console.log(`  👤 User:          ${testUser.email}`);
  console.log(`  👥 Employees:     ${employees.length}`);
  console.log(`  📦 Subscriptions: ${subscriptions.length}`);
  console.log(`  🔗 Assignments:   ${assignments.length}`);
  console.log(`  💰 Total Monthly: ₹${subscriptions.reduce((sum, s) => sum + s.cost, 0).toLocaleString()}`);
  console.log('═══════════════════════════════════════\n');
}

seed()
  .catch(e => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
