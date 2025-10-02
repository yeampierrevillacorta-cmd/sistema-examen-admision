const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const { exec, spawn } = require('child_process');
const path = require('path');
const os = require('os');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

// Configuración de la conexión a PostgreSQL
const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'exam_results',
  password: '12345Yeam',
  port: 5432,
});

// Detectar sistema operativo
const isWindows = os.platform() === 'win32';

// Generar nuevos exámenes
app.post('/api/generar', async (req, res) => {
  const { numExamenes } = req.body;

  console.log(`Generando ${numExamenes} exámenes...`);

  try {
    // Paso 1: Generar exámenes con el número especificado
    const pythonCmd = isWindows ? 'python' : 'python3';
    const generateExamsCmd = `cd backend && ${pythonCmd} scripts/generar_examenes.py ${numExamenes}`;

    exec(generateExamsCmd, { shell: true }, (error, stdout, stderr) => {
      if (error) {
        console.error('Error al generar exámenes:', error);
        return res.status(500).json({ error: 'Error al generar exámenes: ' + error.message });
      }

      console.log('Exámenes generados, generando claves...');

      // Paso 2: Generar claves
      const generateKeysCmd = `cd backend && ${pythonCmd} scripts/generar_claves.py`;

      exec(generateKeysCmd, { shell: true }, (error, stdout, stderr) => {
        if (error) {
          console.error('Error al generar claves:', error);
          return res.status(500).json({ error: 'Error al generar claves: ' + error.message });
        }

        console.log('Claves generadas, compilando evaluador...');

        // Paso 3: Compilar el evaluador en C
        const compileCmd = isWindows
          ? 'cd src && gcc -o evaluador.exe evaluador.c utils.c csv_parser.c db_connector.c -lpq -pthread'
          : 'cd src && gcc -o evaluador evaluador.c utils.c csv_parser.c db_connector.c -lpq -pthread';

        exec(compileCmd, { shell: true }, (error, stdout, stderr) => {
          if (error) {
            console.error('Error al compilar:', error);
            console.error('stderr:', stderr);
            return res.status(500).json({
              error: 'Error al compilar: ' + error.message,
              details: 'Asegúrate de tener GCC instalado y las librerías de PostgreSQL (libpq)'
            });
          }

          console.log('Evaluador compilado, ejecutando evaluación...');

          // Paso 4: Ejecutar el evaluador con el número de exámenes
          const evaluatorPath = path.resolve(__dirname, '..', 'src');
          const evaluatorExe = isWindows ? 'evaluador.exe' : './evaluador';

          // Detectar número de núcleos del sistema
          const numCores = os.cpus().length;
          const threadsToUse = Math.min(numCores, 16); // Máximo 16 hilos

          console.log(`Sistema detectado: ${numCores} núcleos, usando ${threadsToUse} hilos`);

          // Pasar número de exámenes y hilos como argumentos
          const runCmd = `${evaluatorExe} ${numExamenes} ${threadsToUse}`;

          exec(runCmd, {
            shell: true,
            cwd: evaluatorPath,
            timeout: 300000 // 5 minutos timeout
          }, (error, stdout, stderr) => {
            if (error) {
              console.error('Error al evaluar exámenes:', error);
              console.error('stdout:', stdout);
              console.error('stderr:', stderr);
              return res.status(500).json({
                error: 'Error al evaluar exámenes: ' + error.message,
                stdout: stdout,
                stderr: stderr
              });
            }

            console.log('Evaluación completada');
            console.log('stdout:', stdout);

            res.json({
              message: `${numExamenes} exámenes generados y evaluados correctamente usando ${threadsToUse} hilos`,
              stdout: stdout,
              stderr: stderr,
              cores_detected: numCores,
              threads_used: threadsToUse
            });
          });
        });
      });
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error interno del servidor: ' + error.message });
  }
});

// Obtener resultados
app.get('/api/resultados', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        exam_id,
        score,
        correct_answers,
        incorrect_answers,
        invalid_answers,
        evaluation_date
      FROM exam_results 
      ORDER BY score DESC
    `);

    res.json(rows);
  } catch (error) {
    console.error('Error al obtener resultados:', error);
    res.status(500).json({ error: 'Error al obtener resultados: ' + error.message });
  }
});

// Obtener estadísticas actuales
app.get('/api/estadisticas', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        total_exams,
        average_score,
        min_score,
        max_score,
        processing_time,
        evaluation_date
      FROM exam_statistics 
      ORDER BY evaluation_date DESC
      LIMIT 1
    `);

    if (rows.length === 0) {
      // Si no hay estadísticas, calcular desde exam_results
      const { rows: resultRows } = await pool.query(`
        SELECT 
          COUNT(*) as total_exams,
          AVG(score::float / 100) as average_score,
          MIN(score::float / 100) as min_score,
          MAX(score::float / 100) as max_score
        FROM exam_results
      `);

      if (resultRows.length > 0 && resultRows[0].total_exams > 0) {
        res.json({
          total_exams: parseInt(resultRows[0].total_exams),
          average_score: parseFloat(resultRows[0].average_score) || 0,
          min_score: parseFloat(resultRows[0].min_score) || 0,
          max_score: parseFloat(resultRows[0].max_score) || 0,
          processing_time: 0
        });
      } else {
        res.json({});
      }
    } else {
      res.json(rows[0]);
    }
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    res.status(500).json({ error: 'Error al obtener estadísticas: ' + error.message });
  }
});

// Obtener historial de estadísticas
app.get('/api/historial-estadisticas', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        id,
        total_exams,
        average_score,
        min_score,
        max_score,
        processing_time,
        evaluation_date
      FROM exam_statistics 
      ORDER BY evaluation_date DESC
      LIMIT 20
    `);

    // Formatear los datos para el gráfico
    const historial = rows.map(row => ({
      id: row.id,
      fecha: row.evaluation_date,
      totalExamenes: row.total_exams,
      puntajePromedio: parseFloat(row.average_score) || 0,
      puntajeMinimo: parseFloat(row.min_score) || 0,
      puntajeMaximo: parseFloat(row.max_score) || 0,
      tiempoProcesamiento: parseFloat(row.processing_time) || 0,
      velocidad: row.total_exams > 0 && row.processing_time > 0 ?
        row.total_exams / parseFloat(row.processing_time) : 0
    })).reverse(); // Invertir para mostrar cronológicamente

    res.json(historial);
  } catch (error) {
    console.error('Error al obtener historial de estadísticas:', error);
    res.status(500).json({ error: 'Error al obtener historial: ' + error.message });
  }
});

// Ruta para la página principal
app.get('/', (req, res) => {
  res.json({
    message: 'API del Sistema de Evaluación de Exámenes Paralelo',
    endpoints: {
      'POST /api/generar': 'Generar y evaluar exámenes (body: {numExamenes: number})',
      'GET /api/resultados': 'Obtener resultados de evaluación',
      'GET /api/estadisticas': 'Obtener estadísticas de la última evaluación',
      'GET /api/historial-estadisticas': 'Obtener historial de estadísticas'
    },
    system_info: {
      platform: os.platform(),
      cores: os.cpus().length,
      architecture: os.arch()
    },
    status: 'Servidor funcionando correctamente'
  });
});

// Endpoint de prueba para verificar dependencias
app.get('/api/test', (req, res) => {
  const tests = [];

  // Test Python
  exec('python --version', (error, stdout, stderr) => {
    if (error) {
      tests.push({ name: 'Python', status: 'ERROR', message: error.message });
    } else {
      tests.push({ name: 'Python', status: 'OK', version: stdout.trim() });
    }
  });

  // Test GCC
  exec('gcc --version', (error, stdout, stderr) => {
    if (error) {
      tests.push({ name: 'GCC', status: 'ERROR', message: error.message });
    } else {
      tests.push({ name: 'GCC', status: 'OK', version: stdout.split('\n')[0] });
    }
  });

  setTimeout(() => {
    res.json({
      platform: os.platform(),
      cores: os.cpus().length,
      architecture: os.arch(),
      tests: tests
    });
  }, 1000);
});

app.listen(port, () => {
  console.log(`Servidor ejecutándose en http://localhost:${port}`);
  console.log(`Plataforma: ${os.platform()}`);
  console.log(`Núcleos disponibles: ${os.cpus().length}`);
  console.log('Endpoints disponibles:');
  console.log('  GET  / - Información de la API');
  console.log('  GET  /api/test - Verificar dependencias');
  console.log('  POST /api/generar - Generar exámenes');
  console.log('  GET  /api/resultados - Obtener resultados');
  console.log('  GET  /api/estadisticas - Obtener estadísticas');
  console.log('  GET  /api/historial-estadisticas - Obtener historial');
});