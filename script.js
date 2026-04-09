let currentRole = "";
let currentUser = "";

/* DATA */
let logs = JSON.parse(localStorage.getItem("logs")) || {};
let courses = JSON.parse(localStorage.getItem("courses")) || {};
let announcements = JSON.parse(localStorage.getItem("announcements")) || {};
let assignments = JSON.parse(localStorage.getItem("assignments")) || {};
let submissions = JSON.parse(localStorage.getItem("submissions")) || {};
let tasks = JSON.parse(localStorage.getItem("tasks")) || {};
let notes = JSON.parse(localStorage.getItem("notes")) || {};

/* LOG */
function addLog(action){
if(!logs[currentUser]){
logs[currentUser] = [];
}

logs[currentUser].push(`[${new Date().toLocaleString()}] ${action}`);
localStorage.setItem("logs", JSON.stringify(logs));
}

/* PASSWORD */
function togglePassword(){
let p = document.getElementById("password");
p.type = (p.type === "password") ? "text" : "password";
}

/* LOGIN */
function login(){
let role = document.getElementById("role").value;
let email = document.getElementById("email").value.trim();
let password = document.getElementById("password").value.trim();

if(email === "" || password === ""){
document.getElementById("error").innerText = "Fill all fields";
return;
}

currentRole = role;
currentUser = email;

document.getElementById("loginPage").style.display="none";
document.getElementById("header").style.display="block";
document.getElementById("sidebar").style.display="block";
document.getElementById("mainContent").style.display="block";

updateSidebarForRole();

addLog("Logged in");
showPage("dashboard");
}

/* SIDEBAR CONTROL */
function updateSidebarForRole(){
let links = document.querySelectorAll("#sidebar a");

links.forEach(link=>{
let text = link.innerText.toLowerCase();

if(currentRole === "instructor"){
if(text.includes("task tracker") || text.includes("self notes")){
link.style.display = "none";
}
}
});
}

/* NAVIGATION */
function showPage(page){
let c = document.getElementById("contentArea");

if(page === "dashboard"){

let html = `<h2>Dashboard</h2><p>Welcome ${currentUser}</p><div class="dashboard-grid">`;

/* INSTRUCTOR */
if(currentRole === "instructor"){

let myCourses = (courses.all || []).filter(c => c.owner === currentUser);

myCourses.forEach(c=>{
html += `
<div class="card" style="width:200px;cursor:pointer;" onclick="openCourse('${c.code}')">
<h3>${c.name}</h3>
<p>${c.description || ""}</p>
</div>
`;
});
}

/* STUDENT */
else{

let enrolled = (courses.enrolled && courses.enrolled[currentUser]) || [];

enrolled.forEach(c=>{
html += `
<div class="card" style="width:200px;">
<h3>${c.name}</h3>
<p>${c.description || ""}</p>

<button onclick="openCourse('${c.code}')">View</button>
<button onclick="unenrollCourse('${c.code}')">Unenroll</button>
</div>
`;
});
}


html += `</div>`;
c.innerHTML = html;
}


else if(page === "courses" && currentRole === "instructor"){
c.innerHTML = `
<h2>Course Management</h2>
<input id="courseName" placeholder="Course Name">
<textarea id="courseDesc" placeholder="Course Description"></textarea>
<button onclick="createCourse()">Create Course</button>
<ul id="courseList"></ul>
`;
}



else if(page === "courses" && currentRole === "student"){
c.innerHTML = `
<h2>Available Courses</h2>
<input id="joinCode" placeholder="Enter Class Code">
<button onclick="enrollCourse()">Enroll</button>
<ul id="courseList"></ul>
`;
renderCourses();
}

else if(page === "announcements"){
c.innerHTML = `
<h2>Announcements</h2>

${currentRole === "instructor" ? `
<select id="announceCourse">
${(courses.all || [])
.filter(c => c.owner === currentUser)
.map(c => `<option value="${c.code}">${c.name}</option>`)
.join("")}
</select>

<input id="announceInput" placeholder="Write announcement">
<button onclick="postAnnouncement()">Post</button>
` : ""}

<ul id="announceList"></ul>
`;

renderAnnouncements();
}

else if(page === "assignments"){
c.innerHTML = `
<h2>Assignments</h2>
${currentRole === "instructor" ? `
<select id="assignCourse">
${(courses.all || [])
.filter(c => c.owner === currentUser)
.map(c => `<option value="${c.code}">${c.name}</option>`)
.join("")}
</select>

<input id="assignTitle" placeholder="Title">
<input id="assignDeadline" type="date">
<button onclick="createAssignment()">Create</button>
` : ""}
<ul id="assignList"></ul>
`;
renderAssignments();
}

else if(page === "tasks" && currentRole === "student"){
c.innerHTML = `
<h2>Task Tracker</h2>
<input id="taskInput">
<button onclick="addTask()">Add Task</button>
<ul id="taskList"></ul>
`;
renderTasks();
}

else if(page === "notes" && currentRole === "student"){
c.innerHTML = `
<h2>Self Notes</h2>
<textarea id="noteInput"></textarea>
<button onclick="saveNote()">Save Note</button>
<ul id="noteList"></ul>
`;
renderNotes();
}

else if(page === "logs"){
c.innerHTML = `<h2>My Activity Logs</h2><ul id="logList"></ul>`;
renderLogs();
}

else{
c.innerHTML = `<h2>Access Denied</h2>`;
}
}



/* COURSES */
function createCourse(){
let name = document.getElementById("courseName").value;
let desc = document.getElementById("courseDesc").value;

let code = Math.random().toString(36).substring(2,7);

if(!courses.all) courses.all = [];

courses.all.push({
name,
code,
owner: currentUser,
description: desc,
files: []
});

localStorage.setItem("courses", JSON.stringify(courses));
addLog("Created course");
renderCourses();
}



function deleteCourse(index){
courses.all.splice(index, 1);

localStorage.setItem("courses", JSON.stringify(courses));
addLog("Deleted course");
renderCourses();
}


function removeStudentFromCourse(courseCode, studentName){

/* find course */
let course = (courses.all || []).find(c => c.code === courseCode);

/* BLOCK if not owner */
if(course.owner !== currentUser){
alert("You are not allowed to remove students from this course.");
return;
}

let confirmAction = confirm(`⚠ Remove ${studentName} from this course?`);
if(!confirmAction) return;

if(!courses.enrolled[studentName]) return;

courses.enrolled[studentName] =
courses.enrolled[studentName].filter(c => c.code !== courseCode);

localStorage.setItem("courses", JSON.stringify(courses));

addLog("Removed student from course");

openCourse(courseCode);
}



function enrollCourse(){
let code = document.getElementById("joinCode").value.trim();

let course = (courses.all || []).find(c => c.code === code);

if(!course){
alert("Invalid course code");
return;
}

if(!courses.enrolled) courses.enrolled = {};
if(!courses.enrolled[currentUser]) courses.enrolled[currentUser] = [];

/* prevent duplicate enroll */
let already = courses.enrolled[currentUser].find(c => c.code === code);
if(already){
alert("Already enrolled");
return;
}

courses.enrolled[currentUser].push(course);

localStorage.setItem("courses", JSON.stringify(courses));
addLog("Enrolled in course");
renderCourses();
}


function unenrollCourse(courseCode){

let confirmAction = confirm("⚠ Are you sure you want to unenroll from this course?");
if(!confirmAction) return;

if(!courses.enrolled || !courses.enrolled[currentUser]) return;

/* remove course */
courses.enrolled[currentUser] =
courses.enrolled[currentUser].filter(c => c.code !== courseCode);

localStorage.setItem("courses", JSON.stringify(courses));

addLog("Unenrolled from course");

/* refresh only dashboard instead of full reload */
showPage("dashboard");
}





function openCourse(code){

let course = (courses.all || []).find(c => c.code === code);
if(!course) return;

let c = document.getElementById("contentArea");

/* =========================
   INSTRUCTOR VIEW
========================= */
if(currentRole === "instructor" && course.owner === currentUser){

let enrolledStudents = Object.keys(courses.enrolled || {})
.filter(user =>
(courses.enrolled[user] || []).some(c => c.code === code)
);

c.innerHTML = `
<div class="course-header">
<h2>${course.name}</h2>
<p>${course.description || ""}</p>
</div>

<h3>Enrolled Students</h3>
<ul>
${enrolledStudents.map(s=>`
<li>
${s}
<button onclick="removeStudentFromCourse('${code}','${s}')">
Remove
</button>
</li>
`).join("")}
</ul>

<h3>Assignments</h3>
<ul>
${(assignments.all || [])
.filter(a => a.courseCode === code)
.map(a => `<li>${a.title} - Due: ${a.deadline}</li>`)
.join("")}
</ul>
`;
}

/* =========================
   STUDENT VIEW (HIDDEN STUDENTS)
========================= */
else{

c.innerHTML = `
<div class="course-header">
<h2>${course.name}</h2>
<p>${course.description || ""}</p>
</div>

<h3>Assignments</h3>
<ul>
${(assignments.all || [])
.filter(a => a.courseCode === code)
.map(a => {
let mySub = (submissions[a.courseCode] || [])
.find(s => s.user === currentUser);

return `
<li>
<b>${a.title}</b> - Due: ${a.deadline}<br>

<input type="file" onchange="submitAssignment(event, ${assignments.all.indexOf(a)})"><br>

Grade: ${mySub?.grade || "Not graded"}<br>
Feedback: ${mySub?.feedback || "No feedback"}
</li>
`;
}).join("")}
</ul>
`;
}
}





function renderCourses(){
let list = document.getElementById("courseList");
if(!list) return;

list.innerHTML = "";

/* INSTRUCTOR VIEW */
if(currentRole === "instructor"){

let myCourses = (courses.all || []).filter(c => c.owner === currentUser);

myCourses.forEach(c=>{
let li = document.createElement("li");

li.innerHTML = `
<b>${c.name}</b> (Code: ${c.code})<br>
${c.description || ""}<br>

<input type="file" onchange="addFile(event, '${c.code}')">

<ul>
${(c.files || []).map(f => `<li>${f}</li>`).join("")}
</ul>

<button onclick="deleteCourse(${courses.all.indexOf(c)})">Delete</button>
`;

list.appendChild(li);
});
}

/* STUDENT VIEW */
else{

let enrolled = (courses.enrolled && courses.enrolled[currentUser]) || [];

enrolled.forEach(c=>{
let li = document.createElement("li");

li.innerHTML = `
<b>${c.name}</b><br>
${c.description || ""}

<ul>
${(c.files || []).map(f => `<li>${f}</li>`).join("")}
</ul>
`;

list.appendChild(li);
});
}
}


function addFile(event, code){
let file = event.target.files[0];
if(!file) return;

let course = courses.all.find(c => c.code === code);

if(!course.files) course.files = [];
course.files.push(file.name); // store name only

localStorage.setItem("courses", JSON.stringify(courses));
addLog("Added file to course");
renderCourses();
}



/* ANNOUNCEMENTS - UPDATED */
function postAnnouncement(){
let text = document.getElementById("announceInput").value;
let courseCode = document.getElementById("announceCourse").value;

if(!announcements.all) announcements.all = [];

announcements.all.push({
text,
courseCode,
author: currentUser
});

localStorage.setItem("announcements", JSON.stringify(announcements));
addLog("Posted announcement");
renderAnnouncements();
}


function renderAnnouncements(){
let list = document.getElementById("announceList");
if(!list) return;

list.innerHTML = "";

/* INSTRUCTOR VIEW */
if(currentRole === "instructor"){

let myCourses = (courses.all || [])
.filter(c => c.owner === currentUser)
.map(c => c.code);

(announcements.all || [])
.filter(a => myCourses.includes(a.courseCode))
.forEach((a, index)=>{
let li = document.createElement("li");

li.innerHTML = `
${a.text} <br>
<small>Course: ${a.courseCode}</small>
<button onclick="editAnnouncement(${index})" style="margin-left:10px;width:auto;">Edit</button>
<button onclick="deleteAnnouncement(${index})" style="margin-left:5px;width:auto;">Delete</button>
`;

list.appendChild(li);
});
}

/* STUDENT VIEW */
else{

let enrolled = (courses.enrolled && courses.enrolled[currentUser]) || [];
let enrolledCodes = enrolled.map(c => c.code);

(announcements.all || [])
.filter(a => enrolledCodes.includes(a.courseCode))
.forEach(a=>{
let li = document.createElement("li");

li.innerHTML = `
${a.text} <br>
<small>Course: ${a.courseCode}</small>
`;

list.appendChild(li);
});
}
}


/* ANNOUNCEMENT ACTIONS */
function deleteAnnouncement(index){
announcements.all.splice(index, 1);

localStorage.setItem("announcements", JSON.stringify(announcements));
addLog("Deleted announcement");
renderAnnouncements();
}

function editAnnouncement(index){
let newText = prompt("Edit announcement:", announcements.all[index].text);

if(newText !== null){
announcements.all[index].text = newText;

localStorage.setItem("announcements", JSON.stringify(announcements));
addLog("Edited announcement");
renderAnnouncements();
}
}

/* ASSIGNMENTS - UPDATED */
function createAssignment(){
let title = document.getElementById("assignTitle").value;
let deadline = document.getElementById("assignDeadline").value;
let courseCode = document.getElementById("assignCourse").value;

if(!assignments.all) assignments.all = [];

let newAssign = {
title,
deadline,
courseCode,
author: currentUser
};

assignments.all.push(newAssign);

localStorage.setItem("assignments", JSON.stringify(assignments));

addLog("Created assignment");

/* 🔥 AUTO ADD TO STUDENT TASKS */
let enrolledUsers = courses.enrolled || {};

for(let user in enrolledUsers){
let userCourses = enrolledUsers[user];

let enrolled = userCourses.find(c => c.code === courseCode);

if(enrolled){
if(!tasks[user]) tasks[user] = [];

tasks[user].push({
task: `Assignment: ${title}`,
done: false
});
}
}

localStorage.setItem("tasks", JSON.stringify(tasks));

renderAssignments();
}


function renderAssignments(){
let list = document.getElementById("assignList");
if(!list) return;

list.innerHTML = "";

/* INSTRUCTOR VIEW */
if(currentRole === "instructor"){

let myCourses = (courses.all || [])
.filter(c => c.owner === currentUser)
.map(c => c.code);

(assignments.all || []).forEach((a, index)=>{
if(!myCourses.includes(a.courseCode)) return;

let li = document.createElement("li");

let subs = (submissions[index] || [])
.filter(s => s.courseCode === a.courseCode);


li.innerHTML = `
<b>${a.title}</b> - Due: ${a.deadline}<br>
<small>Course: ${a.courseCode}</small>

<ul>
${subs.map((s, i)=>`
<li>
${s.user} - ${s.file}<br>

Grade: ${s.grade || "N/A"}<br>
Feedback: ${s.feedback || "None"}

<div class="action-buttons">
<button class="btn-grade" onclick="gradeSubmission(${index}, ${i})">Grade</button>
<button class="btn-delete" onclick="deleteGrade(${index}, ${i})">Delete</button>
</div>


</li>
`).join("")}
</ul>
`;

list.appendChild(li);
});
}

/* STUDENT VIEW */
else{

let enrolled = (courses.enrolled && courses.enrolled[currentUser]) || [];
let codes = enrolled.map(c => c.code);

(assignments.all || []).forEach((a, index)=>{
if(!codes.includes(a.courseCode)) return;

let mySub = (submissions[index] || []).find(s => s.user === currentUser);

let li = document.createElement("li");

li.innerHTML = `
<b>${a.title}</b> - Due: ${a.deadline}<br>

<input type="file" onchange="submitAssignment(event, ${index})"><br>

Grade: ${mySub?.grade || "Not graded"}<br>
Feedback: ${mySub?.feedback || "No feedback"}
`;

list.appendChild(li);
});
}

}

function gradeSubmission(assignIndex, subIndex){function gradeSubmission(assignIndex, subIndex){

let assignment = assignments.all[assignIndex];
if(!assignment) return;

let submission = (submissions[assignIndex] || [])[subIndex];
if(!submission) return;

/* SECURITY CHECK: must belong to same course */
if(submission.courseCode !== assignment.courseCode){
alert("Invalid submission scope");
return;
}

/* only instructor of course */
let course = (courses.all || []).find(c => c.code === assignment.courseCode);

if(!course || course.owner !== currentUser){
alert("Not allowed");
return;
}

let grade = prompt("Enter grade:");
let feedback = prompt("Enter feedback:");

if(grade === null || feedback === null) return;

/* ensure only correct submission is updated */
submission.grade = grade;
submission.feedback = feedback;

localStorage.setItem("submissions", JSON.stringify(submissions));

addLog("Graded submission");
renderAssignments();
}

let grade = prompt("Enter grade:");
let feedback = prompt("Enter feedback:");

if(grade === null || feedback === null) return;

submissions[assignIndex][subIndex].grade = grade;
submissions[assignIndex][subIndex].feedback = feedback;

localStorage.setItem("submissions", JSON.stringify(submissions));

addLog("Graded submission");
renderAssignments();
}


function deleteGrade(assignIndex, subIndex){

let assignment = assignments.all[assignIndex];
let submission = (submissions[assignIndex] || [])[subIndex];

if(!assignment || !submission) return;

/* ensure same course */
if(submission.courseCode !== assignment.courseCode){
alert("Invalid operation");
return;
}

/* only instructor */
let course = (courses.all || []).find(c => c.code === assignment.courseCode);
if(!course || course.owner !== currentUser){
alert("Not allowed");
return;
}

delete submissions[assignIndex][subIndex].grade;
delete submissions[assignIndex][subIndex].feedback;

localStorage.setItem("submissions", JSON.stringify(submissions));

addLog("Removed grade");
renderAssignments();
}



function submitAssignment(event, index){
let file = event.target.files[0];
if(!file) return;

let assignment = assignments.all[index];
if(!assignment) return;

if(!submissions[index]) submissions[index] = [];

/* prevent duplicate submit */
let already = submissions[index].find(s => s.user === currentUser);

if(already){
alert("Already submitted");
return;
}

submissions[index].push({
user: currentUser,
file: file.name,
courseCode: assignment.courseCode
});

localStorage.setItem("submissions", JSON.stringify(submissions));

addLog("Submitted assignment");

/* mark task done */
if(tasks[currentUser]){
tasks[currentUser].forEach(t=>{
if(t.task.includes(assignment.title)){
t.done = true;
}});
}

localStorage.setItem("tasks", JSON.stringify(tasks));

alert("Submitted!");
}




/* ASSIGNMENT ACTIONS */
function deleteAssignment(index){
assignments.all.splice(index, 1);

localStorage.setItem("assignments", JSON.stringify(assignments));
addLog("Deleted assignment");
renderAssignments();
}

function editAssignment(index){
let newTitle = prompt("Edit title:", assignments.all[index].title);
let newDeadline = prompt("Edit deadline:", assignments.all[index].deadline);

if(newTitle !== null && newDeadline !== null){
assignments.all[index].title = newTitle;
assignments.all[index].deadline = newDeadline;

localStorage.setItem("assignments", JSON.stringify(assignments));
addLog("Edited assignment");
renderAssignments();
}
}

/* TASKS */
function addTask(){
let t = document.getElementById("taskInput").value;

if(!tasks[currentUser]) tasks[currentUser] = [];
tasks[currentUser].push({task:t, done:false});

localStorage.setItem("tasks", JSON.stringify(tasks));
addLog("Added task");
renderTasks();
}

function renderTasks(){
let list = document.getElementById("taskList");
if(!list) return;

list.innerHTML = "";

(tasks[currentUser] || []).forEach(t=>{
let li = document.createElement("li");

li.innerHTML = `
${t.task} 
<span class="${t.done ? "task-done" : "task-pending"}">
${t.done ? "✔ Completed" : "✖ Pending"}
</span>
`;


list.appendChild(li);
});
}


/* NOTES */
function saveNote(){
let note = document.getElementById("noteInput").value;

if(!notes[currentUser]) notes[currentUser] = [];
notes[currentUser].push(note);

localStorage.setItem("notes", JSON.stringify(notes));
addLog("Saved note");
renderNotes();
}

function deleteNote(index){
notes[currentUser].splice(index, 1);

localStorage.setItem("notes", JSON.stringify(notes));
addLog("Deleted note");
renderNotes();
}

function renderNotes(){
let list = document.getElementById("noteList");
if(!list) return;

list.innerHTML = "";

(notes[currentUser] || []).forEach((n, index)=>{
let li = document.createElement("li");

li.innerHTML = `
${n}
<button onclick="deleteNote(${index})" style="float:right;width:auto;padding:5px 10px;">
Delete
</button>
`;

list.appendChild(li);
});
}

/* LOGS */
function renderLogs(){
let list = document.getElementById("logList");
if(!list) return;

list.innerHTML = "";

let userLogs = logs[currentUser] || [];

userLogs.forEach(l=>{
let li = document.createElement("li");
li.innerText = l;
list.appendChild(li);
});
}

/* LOGOUT */
function logout(){
addLog("Logged out");
location.reload();
}
