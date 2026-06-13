const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Initialize SQLite database
const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        // Create table if it doesn't exist
        db.run(`CREATE TABLE IF NOT EXISTS views (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            targetY REAL NOT NULL,
            radius REAL NOT NULL,
            angle REAL NOT NULL,
            isOrbiting INTEGER NOT NULL,
            tapeAnchors TEXT,
            isStraightMode INTEGER DEFAULT 0,
            annotations TEXT
        )`, (err) => {
            if (err) {
                console.error('Error creating table', err.message);
            } else {
                console.log('Views table ready.');
                db.get("SELECT COUNT(*) as count FROM views", (err, row) => {
                    if (row && row.count === 0) {
                        const insert = 'INSERT INTO views (name, targetY, radius, angle, isOrbiting) VALUES (?,?,?,?,?)';
                        db.run(insert, ['Vue Globale (Face)', 1, 4.5, 0, 0]);
                        db.run(insert, ['Vue Globale (Arrière)', 1, 1.5, Math.PI, 0]);
                        db.run(insert, ['Tour de Cou', 1.724, 0.3, 0, 1]);
                        db.run(insert, ['Tour de Poitrine', 1.531, 0.8, 0, 1]);
                        db.run(insert, ["Largeur d'Épaules", 1.610, 0.8, Math.PI, 0]);
                        db.run(insert, ['Épaule-Poignet', 1.383, 1.0, Math.PI / 2, 0]);
                        db.run(insert, ['Le Dos', 1.433, 0.8, Math.PI, 0]);
                        db.run(insert, ['Bas du corps', 0.303, 1.5, 0, 0]);
                        console.log('Inserted default views from tailleur.');
                    }
                });

                // Auto-migrate: add columns if they don't exist (ignores error if they do)
                db.run('ALTER TABLE views ADD COLUMN tapeAnchors TEXT', () => {});
                db.run('ALTER TABLE views ADD COLUMN isStraightMode INTEGER DEFAULT 0', () => {});
                db.run('ALTER TABLE views ADD COLUMN annotations TEXT', () => {});
            }
        });
    }
});

// API Routes
app.get('/api/views', (req, res) => {
    db.all('SELECT * FROM views', [], (err, rows) => {
        if (err) {
            res.status(400).json({ error: err.message });
            return;
        }
        res.json({
            message: 'success',
            data: rows.map(r => ({
                ...r, 
                isOrbiting: r.isOrbiting === 1,
                isStraightMode: r.isStraightMode
            }))
        });
    });
});

app.post('/api/views', (req, res) => {
    const { name, targetY, radius, angle, isOrbiting, tapeAnchors, isStraightMode, annotations } = req.body;
    db.run(
        `INSERT INTO views (name, targetY, radius, angle, isOrbiting, tapeAnchors, isStraightMode, annotations) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, targetY, radius, angle, isOrbiting ? 1 : 0, tapeAnchors || null, isStraightMode || 0, annotations || null],
        function (err) {
            if (err) {
                res.status(400).json({ error: err.message });
                return;
            }
            res.json({
                message: 'success',
                data: { id: this.lastID, name, targetY, radius, angle, isOrbiting: !!isOrbiting, tapeAnchors, isStraightMode: isStraightMode || 0, annotations }
            });
        }
    );
});

app.put('/api/views/:id', (req, res) => {
    const { name, targetY, radius, angle, isOrbiting, tapeAnchors, isStraightMode, annotations } = req.body;
    db.run(
        `UPDATE views SET name = ?, targetY = ?, radius = ?, angle = ?, isOrbiting = ?, tapeAnchors = ?, isStraightMode = ?, annotations = ? WHERE id = ?`,
        [name, targetY, radius, angle, isOrbiting ? 1 : 0, tapeAnchors || null, isStraightMode || 0, annotations || null, req.params.id],
        function (err) {
            if (err) {
                res.status(400).json({ error: err.message });
                return;
            }
            res.json({
                message: 'success',
                data: { id: parseInt(req.params.id), name, targetY, radius, angle, isOrbiting: !!isOrbiting, tapeAnchors, isStraightMode: isStraightMode || 0, annotations },
                changes: this.changes
            });
        }
    );
});

app.delete('/api/views/:id', (req, res) => {
    db.run(
        'DELETE FROM views WHERE id = ?',
        req.params.id,
        function (err) {
            if (err) {
                res.status(400).json({ error: err.message });
                return;
            }
            res.json({ message: 'deleted', changes: this.changes });
        }
    );
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
