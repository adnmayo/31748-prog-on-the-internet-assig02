-- MySQL dump 10.13  Distrib 9.6.0, for macos15.7 (arm64)
--
-- Host: localhost    Database: uts_trip_tracking
-- ------------------------------------------------------
-- Server version	9.6.0

SET @MYSQLDUMP_TEMP_LOG_BIN = @@SESSION.SQL_LOG_BIN;
SET @@SESSION.SQL_LOG_BIN= 0;

--
-- GTID state at the beginning of the backup 
--

SET @@GLOBAL.GTID_PURGED=/*!80000 '+'*/ '176afca2-1608-11f1-88f2-b08177d0affb:1-277';

--
-- Temporary view structure for view `added_trips_view`
--

DROP TABLE IF EXISTS `added_trips_view`;
/*!50001 DROP VIEW IF EXISTS `added_trips_view`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `added_trips_view` AS SELECT 
 1 AS `airline_reference`,
 1 AS `origin_city`,
 1 AS `destination_city`,
 1 AS `date_of_departure`,
 1 AS `departure_time`,
 1 AS `seats_booked`*/;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `cities`
--

DROP TABLE IF EXISTS `cities`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cities` (
  `city_id` int NOT NULL AUTO_INCREMENT,
  `city_name` varchar(100) NOT NULL,
  `country` varchar(100) NOT NULL DEFAULT 'Australia',
  PRIMARY KEY (`city_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cities`
--

LOCK TABLES `cities` WRITE;
/*!40000 ALTER TABLE `cities` DISABLE KEYS */;
INSERT INTO `cities` VALUES (1,'Sydney','Australia'),(2,'Melbourne','Australia'),(3,'Brisbane','Australia'),(4,'Perth','Australia'),(5,'Adelaide','Australia'),(6,'Canberra','Australia'),(7,'Gold Coast','Australia'),(8,'Hobart','Australia');
/*!40000 ALTER TABLE `cities` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trips`
--

DROP TABLE IF EXISTS `trips`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `trips` (
  `trip_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `airline_reference` varchar(30) NOT NULL,
  `origin_id` int NOT NULL,
  `destination_id` int NOT NULL,
  `departure_date` date NOT NULL,
  `departure_time` time NOT NULL,
  `seats_booked` int NOT NULL,
  PRIMARY KEY (`trip_id`),
  UNIQUE KEY `unique_airline_reference` (`airline_reference`),
  KEY `user_id` (`user_id`),
  KEY `origin_id` (`origin_id`),
  KEY `destination_id` (`destination_id`),
  CONSTRAINT `trips_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `trips_ibfk_2` FOREIGN KEY (`origin_id`) REFERENCES `cities` (`city_id`),
  CONSTRAINT `trips_ibfk_3` FOREIGN KEY (`destination_id`) REFERENCES `cities` (`city_id`),
  CONSTRAINT `trips_chk_1` CHECK ((`origin_id` <> `destination_id`)),
  CONSTRAINT `trips_chk_2` CHECK ((`seats_booked` >= 1))
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trips`
--

LOCK TABLES `trips` WRITE;
/*!40000 ALTER TABLE `trips` DISABLE KEYS */;
INSERT INTO `trips` VALUES (1,2,'HDGEWQ',3,8,'2026-09-07','10:30:00',3),(2,2,'LOOOPI',5,4,'2026-11-10','23:45:00',5),(3,2,'MBKLQA',2,6,'2026-06-11','11:20:00',1),(4,3,'NBKPQE',4,3,'2027-04-21','23:45:00',4),(5,3,'NGMKOD',7,8,'2026-11-19','08:30:00',3),(6,4,'GDHDJE',5,7,'2027-04-03','10:30:00',2),(8,4,'BMXSDR',8,4,'2027-02-11','06:30:00',1),(9,4,'MNCLKD',1,3,'2026-12-04','20:30:00',2);
/*!40000 ALTER TABLE `trips` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `is_admin` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `unique_username` (`username`),
  UNIQUE KEY `unique_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'admin','admin@localhost','$2b$10$2iKLuMFXBt08/Ub0.N8xee8h/Wx/9f.ieKy.X2/hhF9aK03HytBNy',1,'2026-05-27 06:44:41'),(2,'test2','test2@icloud.com','$2b$10$B80rH4NIaPdqVDv6ADEccO2Ne0VflpCVEQuuX9GCwUcUt1K/OQ4Xy',0,'2026-05-27 06:45:29'),(3,'test3','test3@outlook.com','$2b$10$IjbQZoCuIgrYW31Q5dRz1OhkLl/2YclDa12LTakkbMGrXhZXoEpOW',0,'2026-05-27 06:46:38'),(4,'test1','test1@gmail.com','$2b$10$iQMv7m2trJo3X6aQBnypK.YNO/PgztG3d7EynjWMSzwbWiBDA9Utu',0,'2026-05-27 07:15:24'),(5,'test4','test4@gmail.com','$2b$10$iMyxMyV4h7W4XROkFgiJH.7gnZVSbm1spoXuubmxwgRdaiIedVmkq',0,'2026-05-27 07:50:52');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Final view structure for view `added_trips_view`
--

SET @@SESSION.SQL_LOG_BIN = @MYSQLDUMP_TEMP_LOG_BIN;




-- Dump completed on 2026-05-27 18:38:33
