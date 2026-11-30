require("dotenv").config();
const mongoose = require("mongoose");
const Contact = require("./models/Contact");
const Interaction = require("./models/Interaction");

const people = [
  ["Aarav", "Sharma", "aarav@infosys.example", "9876500001", "Infosys", "Software Engineer", ["client", "tech"]],
  ["Priya", "Singh", "priya@tcs.example", "9876500002", "TCS", "HR Manager", ["recruiter"]],
  ["Rohan", "Mehta", "rohan@zomato.example", "9876500003", "Zomato", "Product Manager", ["lead", "tech"]],
  ["Simran", "Kaur", "simran@wipro.example", "9876500004", "Wipro", "Data Analyst", ["client"]],
  ["Karan", "Verma", "karan@paytm.example", "9876500005", "Paytm", "Sales Head", ["lead"]],
  ["Neha", "Gupta", "neha@flipkart.example", "9876500006", "Flipkart", "UX Designer", ["design", "friend"]],
  ["Arjun", "Patel", "arjun@ola.example", "9876500007", "Ola", "Backend Developer", ["tech"]],
  ["Meera", "Nair", "meera@swiggy.example", "9876500008", "Swiggy", "Marketing Lead", ["lead", "marketing"]],
  ["Vikram", "Rao", "vikram@hcl.example", "9876500009", "HCL", "Project Manager", ["client"]],
  ["Anjali", "Das", "anjali@byjus.example", "9876500010", "BYJU'S", "Content Writer", ["friend"]],
  ["Rahul", "Jain", "rahul@razorpay.example", "9876500011", "Razorpay", "DevOps Engineer", ["tech", "recruiter"]],
  ["Divya", "Iyer", "divya@zoho.example", "9876500012", "Zoho", "QA Engineer", ["tech"]],
].map(([firstName, lastName, email, phone, company, designation, tags]) => ({
  firstName, lastName, email, phone, company, designation, tags,
}));

// helpers: a moment N days ago at hh:mm, and a follow-up N days from today at noon
const at = (daysAgo, h, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(h, m, 0, 0);
  return d;
};
const followUp = (offsetDays) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(12, 0, 0, 0);
  return d;
};

// [contact index, type, subject, note, sentiment, date, follow-up, followUpDone]
const log = [
  [0, "meeting", "Architecture review", "Reviewed the migration plan for the Node.js services. Their security team signed off and they want sample code with multi-tenant caching before final budget approval.", "positive", at(0, 14, 30), followUp(0), false],
  [1, "call", "Q4 hiring plan", "Discussed engineering hiring for next quarter. Priya will share the approved headcount by Friday.", "neutral", at(0, 11, 0), followUp(2), false],
  [2, "meeting", "Product demo", "Walked through the dashboard and CSV workflows at their office. Rohan asked for role-based access before rollout.", "champion", at(1, 16, 0), followUp(1), false],
  [4, "email", "Pricing proposal", "Sent the annual pricing proposal with three tiers. Waiting for procurement feedback.", "hesitant", at(1, 10, 15), followUp(-1), false],
  [3, "call", "Renewal check-in", "Simran confirmed the renewal for next year and asked about the new reporting features.", "positive", at(2, 12, 30), null, false],
  [6, "meeting", "Technical sync", "Debugged batch import edge cases and agreed on a fallback for legacy encodings.", "neutral", at(2, 17, 0), followUp(4), false],
  [5, "email", "Design handoff", "Shared the final mockups. Neha will review the component library next week.", "positive", at(3, 9, 45), null, false],
  [7, "meeting", "Lunch with marketing", "Planned the international rollout for next year. Meera is interested in multi-region support.", "champion", at(4, 13, 0), followUp(6), false],
  [8, "call", "Project status", "Vikram flagged a delay in vendor approval and asked for a revised timeline.", "hesitant", at(5, 15, 20), followUp(-2), true],
  [10, "email", "Intro to DevOps", "Introduced Rahul to our infrastructure lead to discuss deployment options.", "neutral", at(6, 11, 10), null, false],
  [9, "call", "Content review", "Anjali sent feedback on the onboarding copy. Two sections need rewriting.", "neutral", at(8, 10, 0), null, false],
  [11, "meeting", "QA walkthrough", "Reviewed test coverage for the API and agreed on a Jest and Supertest plan.", "positive", at(12, 14, 0), null, false],
  [0, "call", "Intro call", "First call about the project scope and timeline.", "neutral", at(35, 11, 0), null, false],
  [2, "email", "Follow-up email", "Sent the product overview deck.", "neutral", at(40, 10, 0), null, false],
  [4, "meeting", "Kick-off", "Met the sales team and discussed expectations.", "positive", at(45, 15, 0), null, false],
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/contact_crm");

  // start clean (this removes contacts saved with older versions)
  await Contact.deleteMany({});
  await Interaction.deleteMany({});
  await Contact.syncIndexes();
  await Interaction.syncIndexes();

  const contacts = await Contact.insertMany(people);
  await Interaction.insertMany(
    log.map(([i, type, subject, note, sentiment, date, followUpDate, followUpDone]) => ({
      contactId: contacts[i]._id, type, subject, note, sentiment, date, followUpDate, followUpDone,
    }))
  );

  console.log("Seeded " + contacts.length + " contacts and " + log.length + " interactions");
  process.exit(0);
})();
