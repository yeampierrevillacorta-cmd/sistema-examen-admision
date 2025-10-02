/**
 * db_connector.c - Implementation of database connector functions
 *
 * This module uses the libpq C library to connect to PostgreSQL.
 * It requires the PostgreSQL client library to be installed.
 */

#include "db_connector.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <limits.h>
#include <libpq-fe.h>
#include "utils.h"

static PGconn *conn = NULL;

int init_db_connection()
{
    const char *conninfo = "dbname=exam_results user=postgres password=12345Yeam host=localhost";

    conn = PQconnectdb(conninfo);

    if (PQstatus(conn) != CONNECTION_OK)
    {
        fprintf(stderr, "Connection to database failed: %s", PQerrorMessage(conn));
        PQfinish(conn);
        conn = NULL;
        return 0;
    }

    log_message("Connected to PostgreSQL database");
    return 1;
}

void close_db_connection()
{
    if (conn != NULL)
    {
        PQfinish(conn);
        conn = NULL;
        log_message("PostgreSQL database connection closed");
    }
}

int save_results_to_db(char **exams, int *scores, int *correct, int *incorrect, int *invalid, int max_exams)
{
    if (!init_db_connection())
    {
        return 0;
    }

    const char *create_table_query =
        "CREATE TABLE IF NOT EXISTS exam_results ("
        "  id SERIAL PRIMARY KEY,"
        "  exam_id VARCHAR(5) NOT NULL UNIQUE,"
        "  score INTEGER NOT NULL,"
        "  correct_answers INTEGER NOT NULL,"
        "  incorrect_answers INTEGER NOT NULL,"
        "  invalid_answers INTEGER NOT NULL,"
        "  evaluation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP"
        ");";

    PGresult *res = PQexec(conn, create_table_query);
    if (PQresultStatus(res) != PGRES_COMMAND_OK)
    {
        fprintf(stderr, "Failed to create table: %s", PQerrorMessage(conn));
        PQclear(res);
        close_db_connection();
        return 0;
    }
    PQclear(res);

    res = PQexec(conn, "BEGIN");
    if (PQresultStatus(res) != PGRES_COMMAND_OK)
    {
        fprintf(stderr, "Failed to begin transaction: %s", PQerrorMessage(conn));
        PQclear(res);
        close_db_connection();
        return 0;
    }
    PQclear(res);

    // Limpiar la tabla y reiniciar la secuencia
    const char *clear_table_query =
        "TRUNCATE TABLE exam_results RESTART IDENTITY CASCADE;";

    res = PQexec(conn, clear_table_query);
    if (PQresultStatus(res) != PGRES_COMMAND_OK)
    {
        fprintf(stderr, "Failed to clear table: %s", PQerrorMessage(conn));
        PQclear(res);
        PQexec(conn, "ROLLBACK");
        close_db_connection();
        return 0;
    }
    PQclear(res);

    const char *insert_query =
        "INSERT INTO exam_results (exam_id, score, correct_answers, incorrect_answers, invalid_answers) VALUES ($1, $2, $3, $4, $5)";

    res = PQprepare(conn, "insert_result", insert_query, 5, NULL);
    if (PQresultStatus(res) != PGRES_COMMAND_OK)
    {
        fprintf(stderr, "Failed to prepare statement: %s", PQerrorMessage(conn));
        PQclear(res);
        PQexec(conn, "ROLLBACK");
        close_db_connection();
        return 0;
    }
    PQclear(res);

    // Insertar cada resultado
    int success_count = 0;
    for (int i = 0; i < max_exams; i++)
    {
        if (exams[i] != NULL)
        {
            char exam_id[6];
            strncpy(exam_id, exams[i], 5);
            exam_id[5] = '\0';

            char score_str[12];
            char correct_str[4];
            char incorrect_str[4];
            char invalid_str[4];

            sprintf(score_str, "%d", scores[i]);
            sprintf(correct_str, "%d", correct[i]);
            sprintf(incorrect_str, "%d", incorrect[i]);
            sprintf(invalid_str, "%d", invalid[i]);

            const char *param_values[5] = {exam_id, score_str, correct_str, incorrect_str, invalid_str};

            res = PQexecPrepared(conn, "insert_result", 5, param_values, NULL, NULL, 0);

            if (PQresultStatus(res) != PGRES_COMMAND_OK)
            {
                fprintf(stderr, "Failed to insert result for exam %s: %s",
                        exam_id, PQerrorMessage(conn));
                PQclear(res);
                PQexec(conn, "ROLLBACK");
                close_db_connection();
                return 0;
            }

            PQclear(res);
            success_count++;

            if (success_count % 100 == 0)
            {
                printf("Saved %d/%d results to database\n", success_count, max_exams);
            }
        }
    }

    // Commit transaction
    res = PQexec(conn, "COMMIT");
    if (PQresultStatus(res) != PGRES_COMMAND_OK)
    {
        fprintf(stderr, "Failed to commit transaction: %s", PQerrorMessage(conn));
        PQclear(res);
        PQexec(conn, "ROLLBACK");
        close_db_connection();
        return 0;
    }
    PQclear(res);

    printf("\nSaved %d exam results to database\n", success_count);

    close_db_connection();
    return (success_count > 0);
}

int save_statistics_to_db(int total_exams, double avg_score, double min_score, double max_score, double processing_time)
{
    if (!init_db_connection())
    {
        return 0;
    }

    const char *create_table_query =
        "CREATE TABLE IF NOT EXISTS exam_statistics ("
        "  id SERIAL PRIMARY KEY,"
        "  total_exams INTEGER NOT NULL,"
        "  average_score REAL NOT NULL,"
        "  min_score REAL NOT NULL,"
        "  max_score REAL NOT NULL,"
        "  processing_time REAL NOT NULL,"
        "  evaluation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP"
        ");";

    PGresult *res = PQexec(conn, create_table_query);
    if (PQresultStatus(res) != PGRES_COMMAND_OK)
    {
        fprintf(stderr, "Failed to create statistics table: %s", PQerrorMessage(conn));
        PQclear(res);
        close_db_connection();
        return 0;
    }
    PQclear(res);

    printf("DEBUG: Guardando estadísticas - Tiempo: %.3f segundos\n", processing_time);

    const char *insert_query =
        "INSERT INTO exam_statistics (total_exams, average_score, min_score, max_score, processing_time) VALUES ($1, $2, $3, $4, $5)";

    char total_str[12];
    char avg_str[20];
    char min_str[20];
    char max_str[20];
    char time_str[20];

    sprintf(total_str, "%d", total_exams);
    sprintf(avg_str, "%.6f", avg_score);
    sprintf(min_str, "%.6f", min_score);
    sprintf(max_str, "%.6f", max_score);
    sprintf(time_str, "%.6f", processing_time);

    printf("DEBUG: Valores a insertar - Total: %s, Avg: %s, Min: %s, Max: %s, Time: %s\n",
           total_str, avg_str, min_str, max_str, time_str);

    const char *param_values[5] = {total_str, avg_str, min_str, max_str, time_str};

    res = PQexecParams(conn, insert_query, 5, NULL, param_values, NULL, NULL, 0);

    if (PQresultStatus(res) != PGRES_COMMAND_OK)
    {
        fprintf(stderr, "Failed to insert statistics: %s", PQerrorMessage(conn));
        PQclear(res);
        close_db_connection();
        return 0;
    }

    printf("DEBUG: Estadísticas insertadas correctamente\n");

    PQclear(res);
    close_db_connection();
    return 1;
}