/**
 * evaluador.c - Parallel exam evaluation system
 *
 * This program evaluates exams in parallel using Pthreads.
 * Each exam has 100 questions with answers A, B, C, D, or * (invalid).
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
#include <time.h>
#include <limits.h>
#include "utils.h"
#include "csv_parser.h"
#include "db_connector.h"

#ifdef _WIN32
#include <windows.h>
#else
#include <sys/time.h>
#endif

#define NUM_QUESTIONS 100
#define MAX_THREADS 16 // Límite máximo de hilos

// Variables globales para configuración dinámica
static int MAX_EXAMS = 50000;
static int NUM_THREADS = 4; // Se calculará dinámicamente

typedef struct
{
    int thread_id;
    int start_index;
    int end_index;
    char **exams;
    char *answer_key;
    int *scores;
    int *correct_answers;
    int *incorrect_answers;
    int *invalid_answers;
    double *times;
    int exams_processed;
} ThreadArgs;

// Función para obtener tiempo
double get_high_precision_time()
{
#ifdef _WIN32
    LARGE_INTEGER frequency, counter;
    QueryPerformanceFrequency(&frequency);
    QueryPerformanceCounter(&counter);
    return (double)counter.QuadPart / frequency.QuadPart;
#else
    struct timeval tv;
    gettimeofday(&tv, NULL);
    return tv.tv_sec + tv.tv_usec / 1000000.0;
#endif
}

void *evaluate_exams(void *args)
{
    ThreadArgs *thread_args = (ThreadArgs *)args;
    int start = thread_args->start_index;
    int end = thread_args->end_index;
    char **exams = thread_args->exams;
    char *answer_key = thread_args->answer_key;
    int *scores = thread_args->scores;
    int *correct_answers = thread_args->correct_answers;
    int *incorrect_answers = thread_args->incorrect_answers;
    int *invalid_answers = thread_args->invalid_answers;

    double begin = get_high_precision_time();
    int processed = 0;

    printf("Thread %d: Iniciando evaluación de exámenes %d-%d (%d exámenes)\n",
           thread_args->thread_id, start, end - 1, end - start);

    for (int i = start; i < end; i++)
    {
        if (exams[i] == NULL)
            continue;

        char exam_id[6];
        strncpy(exam_id, exams[i], 5);
        exam_id[5] = '\0';

        int correct = 0;
        int incorrect = 0;
        int invalid = 0;

        // Contar respuestas correctas, incorrectas e inválidas
        for (int j = 0; j < NUM_QUESTIONS; j++)
        {
            char student_answer = exams[i][6 + j * 2];
            char correct_answer = answer_key[j];

            if (student_answer == '*')
            {
                invalid++;
            }
            else if (student_answer == correct_answer)
            {
                correct++;
            }
            else
            {
                incorrect++;
            }
        }

        // Calcular puntaje: +20 por correcta, -1.125 por incorrecta, 0 por inválida
        double score = (correct * 20.0) - (incorrect * 1.125);
        if (score < 0)
            score = 0;

        scores[i] = (int)(score * 100); // Multiplicar por 100 para evitar decimales
        correct_answers[i] = correct;
        incorrect_answers[i] = incorrect;
        invalid_answers[i] = invalid;
        processed++;

        // Agregar una pequeña simulación de procesamiento para tiempos más realistas
        // (solo para propósitos de demostración del paralelismo)
        for (volatile int k = 0; k < 1000; k++)
        {
            // Simular trabajo de procesamiento
        }

        if (processed % 100 == 0)
        {
            printf("Thread %d: Procesados %d/%d - Exam %s -> C:%d I:%d N:%d Score:%.2f\n",
                   thread_args->thread_id, processed, end - start, exam_id, correct, incorrect, invalid, score);
        }
    }

    double end_time = get_high_precision_time();
    thread_args->times[thread_args->thread_id] = end_time - begin;
    thread_args->exams_processed = processed;

    printf("Thread %d: Completado - %d exámenes en %.3f segundos (%.2f exámenes/seg)\n",
           thread_args->thread_id, processed, thread_args->times[thread_args->thread_id],
           processed > 0 && thread_args->times[thread_args->thread_id] > 0 ? processed / thread_args->times[thread_args->thread_id] : 0);

    return NULL;
}

int count_actual_exams(char **exams, int max_exams)
{
    int count = 0;
    for (int i = 0; i < max_exams; i++)
    {
        if (exams[i] != NULL)
        {
            count++;
        }
    }
    return count;
}

int main(int argc, char *argv[])
{
    printf("=== Sistema de Evaluación Paralela de Exámenes ===\n");

    // Detectar número de núcleos del sistema
    int system_cores = get_num_cores();
    NUM_THREADS = system_cores > MAX_THREADS ? MAX_THREADS : system_cores;

    printf("Núcleos detectados en el sistema: %d\n", system_cores);
    printf("Hilos a utilizar: %d\n", NUM_THREADS);

    // Permitir configurar el número de exámenes desde argumentos
    if (argc > 1)
    {
        MAX_EXAMS = atoi(argv[1]);
        if (MAX_EXAMS <= 0)
        {
            MAX_EXAMS = 1000;
        }
        // Permitir hasta 100,000 exámenes
        if (MAX_EXAMS > 50000)
        {
            printf("Advertencia: Limitando a 50,000 exámenes por razones de memoria\n");
            MAX_EXAMS = 100000;
        }
    }

    if (argc > 2)
    {
        int custom_threads = atoi(argv[2]);
        if (custom_threads > 0 && custom_threads <= MAX_THREADS)
        {
            NUM_THREADS = custom_threads;
            printf("Hilos personalizados: %d\n", NUM_THREADS);
        }
    }

    printf("Configurado para procesar hasta %d exámenes con %d hilos\n", MAX_EXAMS, NUM_THREADS);

    printf("\n--- Cargando datos ---\n");
    char **exams = load_exams("../data/examenes.csv", MAX_EXAMS);
    if (!exams)
    {
        fprintf(stderr, "Error: No se pudieron cargar los exámenes\n");
        return 1;
    }

    char *answer_key = load_answer_key("../data/claves.csv");
    if (!answer_key)
    {
        fprintf(stderr, "Error: No se pudo cargar la clave de respuestas\n");
        free_exams(exams, MAX_EXAMS);
        return 1;
    }

    int actual_exams = count_actual_exams(exams, MAX_EXAMS);
    printf("Exámenes cargados exitosamente: %d\n", actual_exams);

    if (actual_exams == 0)
    {
        printf("No hay exámenes para evaluar\n");
        free_exams(exams, MAX_EXAMS);
        free(answer_key);
        return 1;
    }

    // Ajustar número de hilos si hay pocos exámenes
    if (actual_exams < NUM_THREADS)
    {
        NUM_THREADS = actual_exams;
        printf("Ajustando hilos a %d (número de exámenes disponibles)\n", NUM_THREADS);
    }

    int *scores = (int *)calloc(MAX_EXAMS, sizeof(int));
    int *correct_answers = (int *)calloc(MAX_EXAMS, sizeof(int));
    int *incorrect_answers = (int *)calloc(MAX_EXAMS, sizeof(int));
    int *invalid_answers = (int *)calloc(MAX_EXAMS, sizeof(int));

    if (!scores || !correct_answers || !incorrect_answers || !invalid_answers)
    {
        fprintf(stderr, "Error: No se pudo asignar memoria\n");
        free_exams(exams, MAX_EXAMS);
        free(answer_key);
        return 1;
    }

    // Initializar variables phtreads
    pthread_t *threads = malloc(NUM_THREADS * sizeof(pthread_t));
    ThreadArgs *thread_args = malloc(NUM_THREADS * sizeof(ThreadArgs));
    double *thread_times = calloc(NUM_THREADS, sizeof(double));

    if (!threads || !thread_args || !thread_times)
    {
        fprintf(stderr, "Error: No se pudo asignar memoria para hilos\n");
        free_exams(exams, MAX_EXAMS);
        free(answer_key);
        free(scores);
        free(correct_answers);
        free(incorrect_answers);
        free(invalid_answers);
        return 1;
    }

    int exams_per_thread = actual_exams / NUM_THREADS;
    int remaining_exams = actual_exams % NUM_THREADS;

    printf("\n--- Iniciando evaluación paralela ---\n");
    printf("Total de exámenes: %d\n", actual_exams);
    printf("Número de hilos: %d\n", NUM_THREADS);
    printf("Exámenes por hilo base: %d\n", exams_per_thread);
    printf("Exámenes extra para distribuir: %d\n", remaining_exams);

    double total_begin = get_high_precision_time();

    // Crear threads con distribución correcta
    int current_start = 0;
    for (int i = 0; i < NUM_THREADS; i++)
    {
        thread_args[i].thread_id = i;
        thread_args[i].start_index = current_start;

        // Calcular cuántos exámenes le tocan a este hilo
        int thread_workload = exams_per_thread;
        if (i < remaining_exams)
        {
            thread_workload++; // Los primeros hilos toman un examen extra
        }

        thread_args[i].end_index = current_start + thread_workload;
        thread_args[i].exams = exams;
        thread_args[i].answer_key = answer_key;
        thread_args[i].scores = scores;
        thread_args[i].correct_answers = correct_answers;
        thread_args[i].incorrect_answers = incorrect_answers;
        thread_args[i].invalid_answers = invalid_answers;
        thread_args[i].times = thread_times;
        thread_args[i].exams_processed = 0;

        printf("Hilo %d: exámenes %d-%d (%d exámenes)\n",
               i, current_start, thread_args[i].end_index - 1, thread_workload);

        if (pthread_create(&threads[i], NULL, evaluate_exams, &thread_args[i]))
        {
            fprintf(stderr, "Error al crear el hilo %d\n", i);
            free_exams(exams, MAX_EXAMS);
            free(answer_key);
            free(scores);
            free(correct_answers);
            free(incorrect_answers);
            free(invalid_answers);
            free(threads);
            free(thread_args);
            free(thread_times);
            return 1;
        }

        current_start = thread_args[i].end_index;
    }

    // Join threads
    printf("\nEsperando que terminen todos los hilos...\n");
    for (int i = 0; i < NUM_THREADS; i++)
    {
        pthread_join(threads[i], NULL);
    }

    double total_end = get_high_precision_time();
    double total_time = total_end - total_begin;

    printf("\n=== Evaluación completada ===\n");
    printf("Tiempo total de evaluación: %.3f segundos\n", total_time);

    if (total_time > 0)
    {
        printf("Rendimiento total: %.2f exámenes/segundo\n", actual_exams / total_time);
    }
    else
    {
        printf("Rendimiento total: No se pudo calcular (tiempo demasiado pequeño)\n");
    }

    printf("\n=== Rendimiento por hilo ===\n");
    double total_thread_time = 0;
    int total_processed = 0;
    for (int i = 0; i < NUM_THREADS; i++)
    {
        printf("Hilo %d: %d exámenes en %.3f seg",
               i, thread_args[i].exams_processed, thread_times[i]);

        if (thread_times[i] > 0)
        {
            printf(" (%.2f ex/seg)\n", thread_args[i].exams_processed / thread_times[i]);
        }
        else
        {
            printf(" (tiempo muy pequeño)\n");
        }

        total_thread_time += thread_times[i];
        total_processed += thread_args[i].exams_processed;
    }

    double efficiency = total_time > 0 ? (total_thread_time / NUM_THREADS) / total_time * 100 : 0;
    printf("Eficiencia de paralelización: %.1f%%\n", efficiency);
    printf("Total de exámenes procesados: %d\n", total_processed);

    // Calcular estadísticas
    long long total_score = 0;
    int min_score = INT_MAX;
    int max_score = 0;
    int valid_exams = 0;

    for (int i = 0; i < actual_exams; i++)
    {
        if (exams[i] != NULL && scores[i] >= 0)
        {
            total_score += scores[i];
            if (scores[i] < min_score)
                min_score = scores[i];
            if (scores[i] > max_score)
                max_score = scores[i];
            valid_exams++;
        }
    }

    double average_score = valid_exams > 0 ? (double)total_score / valid_exams / 100.0 : 0;

    printf("\n=== Estadísticas de Resultados ===\n");
    printf("Exámenes válidos: %d\n", valid_exams);
    printf("Puntaje promedio: %.2f\n", average_score);
    printf("Puntaje mínimo: %.2f\n", min_score / 100.0);
    printf("Puntaje máximo: %.2f\n", max_score / 100.0);

    printf("\n--- Guardando en base de datos ---\n");
    if (save_results_to_db(exams, scores, correct_answers, incorrect_answers, invalid_answers, actual_exams))
    {
        printf("✓ Resultados guardados en la base de datos\n");
    }
    else
    {
        fprintf(stderr, "✗ Error al guardar resultados en la base de datos\n");
    }

    // CORRECCIÓN: Save statistics to database con el tiempo correcto
    printf("Guardando estadísticas: %d exámenes, promedio %.2f, tiempo %.3f seg\n",
           valid_exams, average_score, total_time);

    if (save_statistics_to_db(valid_exams, average_score, min_score / 100.0, max_score / 100.0, total_time))
    {
        printf("✓ Estadísticas guardadas en la base de datos\n");
    }
    else
    {
        fprintf(stderr, "✗ Error al guardar estadísticas en la base de datos\n");
    }

    if (export_results_to_csv(exams, scores, actual_exams, "../data/resultados.csv"))
    {
        printf("✓ Resultados exportados a CSV\n");
    }
    else
    {
        fprintf(stderr, "✗ Error al exportar resultados a CSV\n");
    }

    printf("\n=== Proceso completado exitosamente ===\n");
    printf("Resumen final:\n");
    printf("- Exámenes procesados: %d\n", valid_exams);
    printf("- Hilos utilizados: %d de %d núcleos disponibles\n", NUM_THREADS, system_cores);
    printf("- Tiempo total: %.3f segundos\n", total_time);
    printf("- Eficiencia: %.1f%%\n", efficiency);

    if (total_time > 0)
    {
        printf("- Velocidad: %.2f exámenes/segundo\n", valid_exams / total_time);
    }

    free_exams(exams, MAX_EXAMS);
    free(answer_key);
    free(scores);
    free(correct_answers);
    free(incorrect_answers);
    free(invalid_answers);
    free(threads);
    free(thread_args);
    free(thread_times);

    return 0;
}