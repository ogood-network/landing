// Ogood MVP catalog. Each entry lives at its final URL on ogood.network and is
// served as an HTML page to browsers and as ActivityStreams JSON to anything
// that asks for application/activity+json. Later steps move this into D1 and
// add signing and delivery; the URLs and shapes stay the same.
//
// Fields marked `todo` are placeholders to confirm before launch.

export const ORIGIN = "https://ogood.network";

const FIRST_VOLUNTEER_HOWTO = "https://firstinspires.org/ways-to-help/volunteer/how-to-register";
const FIRST_VMS = "https://my.firstinspires.org/VMS/Login.aspx";

export const actors = {
  "coolest-projects-sa": {
    name: "Coolest Projects South Africa",
    summary:
      "A showcase where young creators share the tech projects they have made. Volunteer judges talk to each creator about their project and give them feedback.",
    url: "https://online.coolestprojects.org/CP-sa-2026",
  },
  "ftc-south-africa": {
    name: "FIRST Tech Challenge South Africa",
    summary:
      "Teams of students design, build and program robots to compete in regional and national FIRST Tech Challenge events. Every event runs on volunteers: judges, referees, queuers and more.",
    url: "https://ftc-events.firstinspires.org/2026/region/ZA",
  },
};

export const events = {
  "coolest-projects-sa-2026-cape-town": {
    actor: "coolest-projects-sa",
    name: "Coolest Projects South Africa 2026: Cape Town",
    location: "Cape Town, Western Cape",
    startTime: null,
    todo: "Add the event date and venue.",
    status: "past",
    url: "https://online.coolestprojects.org/CP-sa-2026",
    roles: ["coolest-projects-sa-2026-judge"],
    thanks: {
      heading: "Thank you to our judges",
      text:
        "Every creator at Coolest Projects gets to explain their work to a judge who listens, asks questions and gives feedback. Thank you to everyone who gave their time in Cape Town.",
      names: [],
    },
  },
  "coolest-projects-sa-2026-durban": {
    actor: "coolest-projects-sa",
    name: "Coolest Projects South Africa 2026: Durban",
    location: "Durban, KwaZulu-Natal",
    startTime: null,
    todo: "Add the event date and venue.",
    status: "past",
    url: "https://online.coolestprojects.org/CP-sa-2026",
    roles: ["coolest-projects-sa-2026-judge"],
    thanks: {
      heading: "Thank you to our judges",
      text:
        "Every creator at Coolest Projects gets to explain their work to a judge who listens, asks questions and gives feedback. Thank you to everyone who gave their time in Durban.",
      names: [],
    },
  },
  "ftc-za-2026-27-regionals": {
    actor: "ftc-south-africa",
    name: "FTC South Africa Regionals 2026-27",
    location: "Gauteng and Western Cape",
    startTime: null,
    todo: "Confirm dates and venues. Last season the Gauteng and Western Cape Regionals ran in late January.",
    status: "upcoming",
    url: "https://ftc-events.firstinspires.org/2026/region/ZA",
    roles: ["ftc-za-2026-27-event-volunteer"],
  },
  "ftc-za-2026-27-nationals": {
    actor: "ftc-south-africa",
    name: "FTC South Africa National Championship 2026-27",
    location: "Cape Town (last season's host city)",
    startTime: null,
    todo: "Confirm dates and venue. Last season the South Africa Championship ran in Cape Town in February.",
    status: "upcoming",
    url: "https://ftc-events.firstinspires.org/2026/region/ZA",
    roles: ["ftc-za-2026-27-event-volunteer"],
  },
};

export const roles = {
  "coolest-projects-sa-2026-judge": {
    actor: "coolest-projects-sa",
    name: "Judge",
    summary:
      "Talk to young creators about their projects and score them. Ask why they made it, what was hard and how they solved it, and what they would add with more time. Then give a score out of 50 and a comment for the creator.",
    time: "About 5 to 10 minutes per project",
    where: "In person on the day, or online",
    status: "closed",
    signUp: "https://forms.gle/KjVzFbSBsQhsKzqL9",
    signUpLabel: "Judges' sign-up form",
  },
  "ftc-za-2026-27-event-volunteer": {
    actor: "ftc-south-africa",
    name: "Event volunteer: judge, referee, queuer and more",
    summary:
      "FIRST events need judges, referees, field and queue helpers, inspectors and more. Pick a role when you register, and the event's volunteer coordinator confirms your place and training.",
    time: "One or two event days",
    where: "At the event venue",
    status: "open",
    signUp: FIRST_VMS,
    signUpLabel: "Register on the FIRST volunteer portal",
    howTo: FIRST_VOLUNTEER_HOWTO,
  },
};
