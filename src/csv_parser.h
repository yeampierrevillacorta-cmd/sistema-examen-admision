/**
 * csv_parser.h - Functions for parsing CSV files
 */

#ifndef CSV_PARSER_H
#define CSV_PARSER_H

/**
 * Loads exams from a CSV file
 * Returns an array of strings, each containing an exam ID and answers
 * Format: "00001,A,B,C,D,..."
 */
char **load_exams(const char *filename, int max_exams);

/**
 * Loads the answer key from a CSV file
 * Returns a string of correct answers
 * Format: "A,B,C,D,..."
 */
char *load_answer_key(const char *filename);

#endif /* CSV_PARSER_H */