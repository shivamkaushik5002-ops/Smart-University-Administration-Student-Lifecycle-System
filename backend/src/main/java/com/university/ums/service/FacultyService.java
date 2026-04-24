package com.university.ums.service;

import com.university.ums.dto.AttendanceDto;
import com.university.ums.dto.MarkDto;
import com.university.ums.entity.*;
import com.university.ums.exception.BadRequestException;
import com.university.ums.exception.ResourceNotFoundException;
import com.university.ums.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class FacultyService {

    @Autowired
    private FacultyRepository facultyRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private CourseRepository courseRepository;
    @Autowired
    private EnrollmentRepository enrollmentRepository;
    @Autowired
    private AttendanceRepository attendanceRepository;
    @Autowired
    private MarkRepository markRepository;
    @Autowired
    private StudentRepository studentRepository;
    @Autowired
    private LeaveApplicationRepository leaveApplicationRepository;

    // Get faculty profile by username
    public Faculty getFacultyProfile(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
        Faculty faculty = facultyRepository.findByUser_Id(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Faculty profile not found"));
        // Force-load lazy fields
        if (faculty.getUser() != null)
            faculty.getUser().getFullName();
        if (faculty.getDepartment() != null)
            faculty.getDepartment().getName();
        return faculty;
    }

    // Get courses assigned to this faculty
    public List<Course> getMyCourses(String username) {
        Faculty faculty = getFacultyProfile(username);
        List<Course> courses = courseRepository.findByAssignedFaculty_Id(faculty.getId());
        courses.forEach(c -> {
            if (c.getDepartment() != null)
                c.getDepartment().getName();
        });
        return courses;
    }

    // Get students enrolled in a specific course
    public List<Student> getStudentsInCourse(Long courseId) {
        List<Enrollment> enrollments = enrollmentRepository.findByCourse_Id(courseId);
        return enrollments.stream()
                .filter(e -> e.getStatus() == Enrollment.EnrollmentStatus.ACTIVE)
                .map(e -> {
                    Student s = e.getStudent();
                    // Force-load user so it serializes correctly
                    if (s.getUser() != null) {
                        s.getUser().getFullName();
                        s.getUser().getEmail();
                    }
                    if (s.getDepartment() != null)
                        s.getDepartment().getName();
                    return s;
                })
                .collect(Collectors.toList());
    }

    // Mark attendance for students in a course
    @Transactional
    public String markAttendance(String username, List<AttendanceDto> attendanceDtos) {
        Faculty faculty = getFacultyProfile(username);
        int count = 0;

        for (AttendanceDto dto : attendanceDtos) {
            if (attendanceRepository.existsByStudent_IdAndCourse_IdAndAttendanceDate(
                    dto.getStudentId(), dto.getCourseId(), dto.getAttendanceDate())) {
                continue;
            }

            Student student = studentRepository.findById(dto.getStudentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found: " + dto.getStudentId()));
            Course course = courseRepository.findById(dto.getCourseId())
                    .orElseThrow(() -> new ResourceNotFoundException("Course not found: " + dto.getCourseId()));

            Attendance attendance = new Attendance();
            attendance.setStudent(student);
            attendance.setCourse(course);
            attendance.setAttendanceDate(dto.getAttendanceDate());
            attendance.setStatus(dto.getStatus());
            attendance.setMarkedBy(faculty);
            attendance.setMarkedAt(LocalDateTime.now());
            attendanceRepository.save(attendance);
            count++;
        }
        return "Attendance marked for " + count + " student(s).";
    }

    // Upload marks for a student
    @Transactional
    public Mark uploadMark(String username, MarkDto dto) {
        Faculty faculty = getFacultyProfile(username);

        Student student = studentRepository.findById(dto.getStudentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found: " + dto.getStudentId()));
        Course course = courseRepository.findById(dto.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found: " + dto.getCourseId()));

        String grade = computeGrade(dto.getMarksObtained(), dto.getTotalMarks());

        Mark mark = new Mark();
        mark.setStudent(student);
        mark.setCourse(course);
        mark.setExamType(dto.getExamType());
        mark.setMarksObtained(dto.getMarksObtained());
        mark.setTotalMarks(dto.getTotalMarks());
        mark.setGrade(grade);
        mark.setUploadedBy(faculty);
        mark.setUploadedAt(LocalDateTime.now());
        mark.setAcademicYear(dto.getAcademicYear() != null ? dto.getAcademicYear() : "2024-25");
        mark.setSemester(dto.getSemester() != null ? dto.getSemester() : 1);
        return markRepository.save(mark);
    }

    // Get full student report for a course
    public Map<String, Object> getStudentReport(Long studentId, Long courseId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found: " + studentId));
        if (student.getUser() != null)
            student.getUser().getFullName();

        List<Mark> marks = markRepository.findByStudent_IdAndCourse_Id(studentId, courseId);
        long totalClasses = attendanceRepository.countTotalByStudentAndCourse(studentId, courseId);
        long present = attendanceRepository.countPresentByStudentAndCourse(studentId, courseId);
        double attendancePercent = totalClasses > 0
                ? Math.round((present * 100.0 / totalClasses) * 10.0) / 10.0
                : 0.0;

        Map<String, Object> report = new HashMap<>();
        report.put("studentName", student.getUser().getFullName());
        report.put("enrollmentNumber", student.getEnrollmentNumber());
        report.put("marks", marks);
        report.put("totalClasses", totalClasses);
        report.put("classesPresent", present);
        report.put("attendancePercentage", attendancePercent);
        return report;
    }

    // Get faculty dashboard stats
    public Map<String, Object> getFacultyDashboard(String username) {
        Faculty faculty = getFacultyProfile(username);
        List<Course> courses = courseRepository.findByAssignedFaculty_Id(faculty.getId());

        int totalStudents = 0;
        for (Course course : courses) {
            totalStudents += enrollmentRepository.findByCourse_Id(course.getId())
                    .stream().filter(e -> e.getStatus() == Enrollment.EnrollmentStatus.ACTIVE).count();
        }

        Map<String, Object> dashboard = new HashMap<>();
        dashboard.put("totalCourses", courses.size());
        dashboard.put("totalStudents", totalStudents);
        return dashboard;
    }

    // Review a leave application
    @Transactional
    public String reviewLeave(Long leaveId, String decision, String remarks) {
        LeaveApplication leave = leaveApplicationRepository.findById(leaveId)
                .orElseThrow(() -> new ResourceNotFoundException("Leave application not found: " + leaveId));

        if ("APPROVED".equalsIgnoreCase(decision)) {
            leave.setStatus(LeaveApplication.LeaveStatus.APPROVED);
        } else if ("REJECTED".equalsIgnoreCase(decision)) {
            leave.setStatus(LeaveApplication.LeaveStatus.REJECTED);
        } else {
            throw new BadRequestException("Decision must be APPROVED or REJECTED");
        }
        leave.setRemarks(remarks);
        leave.setReviewedAt(LocalDateTime.now());
        leaveApplicationRepository.save(leave);
        return "Leave application " + decision.toLowerCase() + " successfully.";
    }
    public void deleteFaculty(Long id) {
    Faculty faculty = facultyRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Faculty not found: " + id));

    facultyRepository.delete(faculty);
}

    // All pending leaves
    public List<LeaveApplication> getPendingLeaves() {
        List<LeaveApplication> leaves = leaveApplicationRepository.findByStatus(LeaveApplication.LeaveStatus.PENDING);
        leaves.forEach(l -> {
            if (l.getStudent() != null && l.getStudent().getUser() != null)
                l.getStudent().getUser().getFullName();
        });
        return leaves;
    }

    private String computeGrade(double obtained, double total) {
        double pct = (obtained / total) * 100;
        if (pct >= 90)
            return "O";
        if (pct >= 80)
            return "A+";
        if (pct >= 70)
            return "A";
        if (pct >= 60)
            return "B+";
        if (pct >= 50)
            return "B";
        if (pct >= 40)
            return "C";
        return "F";
    }
}