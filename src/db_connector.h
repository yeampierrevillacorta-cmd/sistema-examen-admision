/**
 * db_connector.h - PostgreSQL database connection functions
 */

#ifndef DB_CONNECTOR_H
#define DB_CONNECTOR_H

/**
 * Saves exam results to the PostgreSQL database
 * Returns 1 on success, 0 on failure
 */
int save_results_to_db(char **exams, int *scores, int *correct, int *incorrect, int *invalid, int max_exams);

/**
 * Saves statistics to the PostgreSQL database
 * Returns 1 on success, 0 on failure
 */
int save_statistics_to_db(int total_exams, double avg_score, double min_score, double max_score, double processing_time);

/**
 * Initializes the database connection
 * Returns 1 on success, 0 on failure
 */
int init_db_connection();

/**
 * Closes the database connection
 */
void close_db_connection();

#endif /* DB_CONNECTOR_H */