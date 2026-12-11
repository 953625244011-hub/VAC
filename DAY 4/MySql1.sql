CREATE TABLE Student_Table(
Student_ID INT PRIMARY KEY,
Student_Name VARCHAR(30),
Dept_ID INT,
Marks INT,
City VARCHAR(30)
);
INSERT INTO Student_Table VALUES(101,'Arun',10,85,'Chennai');
INSERT INTO Student_Table VALUES(102,'Bala',20,65,'Madurai');
INSERT INTO Student_Table VALUES(103,'Charan',10,90,'Coimbator');
INSERT INTO Student_Table VALUES(104,'Divya',30,75,'Chennai');
INSERT INTO Student_Table VALUES(105,'Ezhil',NULL,55,'Rajapalayam');
INSERT INTO Student_Table VALUES(106,'Gokul',20,95,'Madurai');
SELECT * FROM Student_Table;

CREATE TABLE Department22(
Dept_ID INT PRIMARY KEY,
Dept_Name VARCHAR(30),
HOD_Name VARCHAR(30)
);
 INSERT INTO Department22 VALUES(10,'CSE','Ramesh');
 INSERT INTO Department22 VALUES(20,'ECE','Kumar');
 INSERT INTO Department22 VALUES(30,'CSBS','Suresh');
 INSERT INTO Department22 VALUES(40,'Machnical','Raj');
 SELECT * FROM Department22;

 SELECT
    S.Student_Name,
    D.Dept_Name
FROM Students_1 S
INNER JOIN Departments_1 D
ON S.Dept_ID = D.Dept_ID;

SELECT
    S.Student_Name,
    D.Dept_Name
FROM Students_1 S
RIGHT JOIN Departments_1 D
ON S.Dept_ID = D.Dept_ID;

SELECT
    S.Student_Name,
    D.Dept_Name
FROM Students_1 S
LEFT JOIN Departments_1 D
ON S.Dept_ID = D.Dept_ID

UNION

SELECT
    S.Student_Name,
    D.Dept_Name
FROM Students_1 S
RIGHT JOIN Departments_1 D
ON S.Dept_ID = D.Dept_ID;
