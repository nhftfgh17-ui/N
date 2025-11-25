



app.get("/students", async (huselt, hariult) => {
  try {
    const { rows } = await pool.query("SELECT *FROM students ORDER BY id");
    hariult.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    handleError(hariult, err);
  }
});


app.get("/students/:id", async (huselt, hariult) => {
  try {
    const { rows } = await pool.query("SELECT *FROM students ORDER BY id=$1", [
      huselt.params.id,
    ]);
    rows.length
      ? hariult.json({ success: true, data: rows[0] })
      : hariult
          .status(404)
          .json({ success: false, error: "Мэдээлэл байхгүй байна" });
  } catch (err) {
    handleError(hariult, err);
  }
});


app.put("/students/:id", async (huselt, hariult) => {
  const { ner, mergejil, utas } = huselt.body;
  try {
    const q = `UPDATE students SET ner=$1, mergejil=$2, utas=$3 WHERE id=$4 RETURNING *`;
    const { rows } = await pool.query(q, [
      ner,
      mergejil,
      utas,
      huselt.params.id,
    ]);
    rows.length
      ? hariult.json({ success: true, data: rows[0] })
      : hariult
          .status(404)
          .json({ success: false, error: "Мэдээлэл байхгүй байна" });
  } catch (err) {
    handleError(hariult, err);
  }
});


app.delete("/students/:id", async (huselt, hariult) => {
  try {
    const { rows } = await pool.query(
      "DELETE FROM students WHERE id =$1 RETURNING *",
      [huselt.params.id]
    );
    rows.length
      ? hariult.json({ success: true, data: rows[0] })
      : hariult
          .status(404)
          .json({ success: false, error: "Мэдээлэл байхгүй байна" });
  } catch (err) {
    handleError(hariult, err);
  }
});


app.post("/students/import/csv", upload.single("file"), (huselt, hariult) => {
  if (!huselt.file)
    return hariult
      .status(400)
      .json({ success: false, error: "Файл хуулагдсангүй" });


  const results = [];
  const errors = [];
  fs.createReadStream(huselt.file.path)
    .pipe(csv())
    .on("data", (row) => results.push(row))
    .on("end", async () => {
      let imported = 0;
      for (const urdun of results) {
        try {
          await pool.query(
            `INSERT INTO students (ner, mergejil,utas) VALUES ($1, $2, $3)`,
            [urdun.ner, urdun.mergejil || null, urdun.utas || null]
          );
          imported++;
        } catch (err) {
          errors.push({ student: urdun, error: err.message });
        }
      }
      fs.unlinkSync(huselt.file.path);
      hariult.json({
        success: true,
        imported,
        total: results.length,
        errors,
      });
    })
    .on("error", (err) => {
      fs.unlinkSync(huselt.file.path);
      handleError(hariult, err);
    });
});


app.get("/students/export/csv", async (huselt, hariult) => {
  try {
    const { rows } = await pool.query("SELECT * FROM students ORDER BY id");
    if (!rows.length)
      return hariult
        .status(404)
        .json({ success: false, error: " Мэдээлэл байхгүй байна" });


    const csvWriter = createObjectCsvstringifier({
      header: Object.keys(rows[0]).map((key) => ({
        id: key,
        title: key.replace(/_/g, " ").toUpperCase(),

})),
