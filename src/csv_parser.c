/**
 * csv_parser.c - Implementation of CSV parsing functions
 */

#include "csv_parser.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "utils.h"

#define MAX_LINE_LENGTH 1024
#define NUM_QUESTIONS 100

char **load_exams(const char *filename, int max_exams) {
    FILE *fp = fopen(filename, "r");
    if (fp == NULL) {
        fprintf(stderr, "Error: Cannot open file %s\n", filename);
        return NULL;
    }
    
    char **exams = (char **)malloc(max_exams * sizeof(char *));
    if (exams == NULL) {
        fclose(fp);
        return NULL;
    }
    
    // Initialize all pointers to NULL
    for (int i = 0; i < max_exams; i++) {
        exams[i] = NULL;
    }
    
    char line[MAX_LINE_LENGTH];
    int exam_count = 0;
    
    // Skip header if present
    if (fgets(line, MAX_LINE_LENGTH, fp) != NULL) {
        // Check if this is a header or the first exam
        if (line[0] < '0' || line[0] > '9') {
            // It's a header, do nothing
        } else {
            // It's the first exam, rewind and process it
            rewind(fp);
        }
    }
    
    log_message("Loading exams from CSV...");
    
    while (fgets(line, MAX_LINE_LENGTH, fp) != NULL && exam_count < max_exams) {
        // Remove newline character
        line[strcspn(line, "\n")] = '\0';
        
        // Allocate memory for this exam (ID + answers)
        // Format: 00001ABCD... (5 chars for ID, 100 chars for answers)
        exams[exam_count] = (char *)malloc(6 + NUM_QUESTIONS * 2);
        if (exams[exam_count] == NULL) {
            fprintf(stderr, "Error: Memory allocation failed for exam %d\n", exam_count);
            free_exams(exams, max_exams);
            fclose(fp);
            return NULL;
        }
        
        // Parse the line
        char *token = strtok(line, ",");
        if (token == NULL) {
            free(exams[exam_count]);
            exams[exam_count] = NULL;
            continue;
        }
        
        // Copy the ID (first 5 characters)
        strncpy(exams[exam_count], token, 5);
        
        // Parse and copy the answers
        int question = 0;
        while ((token = strtok(NULL, ",")) != NULL && question < NUM_QUESTIONS) {
            exams[exam_count][6 + question*2] = token[0]; // Copy the answer
            exams[exam_count][6 + question*2 + 1] = ',';  // Add comma separator
            question++;
        }
        
        // Null-terminate the string
        exams[exam_count][6 + NUM_QUESTIONS*2 - 1] = '\0';
        
        exam_count++;
        
        if (exam_count % 1000 == 0) {
            print_progress(exam_count, max_exams);
        }
    }
    
    printf("\nLoaded %d exams from %s\n", exam_count, filename);
    
    fclose(fp);
    return exams;
}

char *load_answer_key(const char *filename) {
    FILE *fp = fopen(filename, "r");
    if (fp == NULL) {
        fprintf(stderr, "Error: Cannot open file %s\n", filename);
        return NULL;
    }
    
    // Allocate memory for the answer key (100 questions)
    char *answer_key = (char *)malloc(NUM_QUESTIONS + 1);
    if (answer_key == NULL) {
        fclose(fp);
        return NULL;
    }
    
    char line[MAX_LINE_LENGTH];
    
    // Skip header if present
    if (fgets(line, MAX_LINE_LENGTH, fp) != NULL) {
        // Check if this is a header
        if (line[0] < 'A' || line[0] > 'D') {
            // It's a header, read the next line
            if (fgets(line, MAX_LINE_LENGTH, fp) == NULL) {
                free(answer_key);
                fclose(fp);
                return NULL;
            }
        }
    }
    
    // Remove newline character
    line[strcspn(line, "\n")] = '\0';
    
    // Parse the line with answer key
    char *token = strtok(line, ",");
    int question = 0;
    
    while (token != NULL && question < NUM_QUESTIONS) {
        answer_key[question] = token[0];
        token = strtok(NULL, ",");
        question++;
    }
    
    answer_key[question] = '\0';
    
    printf("Loaded answer key with %d questions from %s\n", question, filename);
    
    fclose(fp);
    return answer_key;
}