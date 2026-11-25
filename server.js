import http from "node:http";

const PORT = 8080;

let nextId = 3;
let books = [
  {
    id: 1,
    isbn: "978-604-0-12345-1",
    title: "Lập trình Java căn bản",
    author: "Nguyễn Văn An",
    publishedYear: 2024,
    availableCopies: 5,
  },
  {
    id: 2,
    isbn: "978-604-0-98765-2",
    title: "Spring Boot thực chiến",
    author: "Trần Minh Khoa",
    publishedYear: 2025,
    availableCopies: 3,
  },
];

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload, null, 2));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk.toString("utf-8");
    });
    req.on("end", () => {
      if (!raw.trim()) {
        return resolve({});
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("JSON không hợp lệ (sai cú pháp)"));
      }
    });
    req.on("error", reject);
  });
}

function validateBookPayload(data, isPartial = false) {
  const errors = [];

  if (!isPartial || Object.hasOwn(data, "isbn")) {
    if (typeof data.isbn !== "string" || !data.isbn.trim()) {
      errors.push("Trường 'isbn' không được để trống");
    }
  }

  if (!isPartial || Object.hasOwn(data, "title")) {
    if (typeof data.title !== "string" || !data.title.trim()) {
      errors.push("Trường 'title' không được để trống");
    }
  }

  if (!isPartial || Object.hasOwn(data, "author")) {
    if (typeof data.author !== "string" || !data.author.trim()) {
      errors.push("Trường 'author' không được để trống");
    }
  }

  if (!isPartial || Object.hasOwn(data, "publishedYear")) {
    if (
      typeof data.publishedYear !== "number" ||
      !Number.isInteger(data.publishedYear) ||
      data.publishedYear < 1900 ||
      data.publishedYear > 2100
    ) {
      errors.push("Trường 'publishedYear' phải là số nguyên hợp lệ");
    }
  }

  if (!isPartial || Object.hasOwn(data, "availableCopies")) {
    if (
      typeof data.availableCopies !== "number" ||
      !Number.isInteger(data.availableCopies) ||
      data.availableCopies < 0
    ) {
      errors.push("Trường 'availableCopies' phải là số nguyên >= 0");
    }
  }

  return errors;
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = urlObj.pathname;
  const method = req.method;

  // GET /api/v1/books (tìm kiếm & phân trang)
  if (method === "GET" && pathname === "/api/v1/books") {
    const keyword = (urlObj.searchParams.get("keyword") || "").trim().toLowerCase();
    const pageRaw = urlObj.searchParams.get("page") ?? "0";
    const sizeRaw = urlObj.searchParams.get("size") ?? "10";
    const page = Number(pageRaw);
    const size = Number(sizeRaw);

    if (!Number.isInteger(page) || page < 0 || !Number.isInteger(size) || size <= 0) {
      return sendJson(res, 400, {
        status: 400,
        error: "Bad Request",
        message: "Tham số 'page' phải >= 0 và 'size' phải > 0",
        path: req.url,
      });
    }

    const filtered = keyword
      ? books.filter(
          (b) =>
            b.title.toLowerCase().includes(keyword) ||
            b.author.toLowerCase().includes(keyword)
        )
      : books;

    const start = page * size;
    const items = filtered.slice(start, start + size);

    return sendJson(res, 200, {
      items,
      page,
      size,
      totalItems: filtered.length,
    });
  }

  // Các endpoint theo ID: /api/v1/books/{id}
  const matchId = pathname.match(/^\/api\/v1\/books\/([^/]+)$/);
  if (matchId) {
    const id = Number(matchId[1]);
    if (!Number.isInteger(id) || id <= 0) {
      return sendJson(res, 400, {
        status: 400,
        error: "Bad Request",
        message: `Định dạng 'id' không hợp lệ: ${matchId[1]}`,
        path: pathname,
      });
    }

    const index = books.findIndex((b) => b.id === id);

    if (method === "GET") {
      if (index === -1) {
        return sendJson(res, 404, {
          status: 404,
          error: "Not Found",
          message: `Không tìm thấy sách với id = ${id}`,
          path: pathname,
        });
      }
      return sendJson(res, 200, books[index]);
    }

    if (method === "PUT" || method === "PATCH") {
      if (index === -1) {
        return sendJson(res, 404, {
          status: 404,
          error: "Not Found",
          message: `Không tìm thấy sách với id = ${id}`,
          path: pathname,
        });
      }

      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        return sendJson(res, 400, {
          status: 400,
          error: "Bad Request",
          message: err.message,
          path: pathname,
        });
      }

      const isPartial = method === "PATCH";
      const errors = validateBookPayload(body, isPartial);
      if (errors.length > 0) {
        return sendJson(res, 400, {
          status: 400,
          error: "Bad Request",
          message: errors.join("; "),
          path: pathname,
        });
      }

      const candidateIsbn = body.isbn ?? books[index].isbn;
      const duplicated = books.some((b) => b.id !== id && b.isbn === candidateIsbn);
      if (duplicated) {
        return sendJson(res, 409, {
          status: 409,
          error: "Conflict",
          message: `ISBN '${candidateIsbn}' đã tồn tại ở sách khác`,
          path: pathname,
        });
      }

      const updated = {
        ...books[index],
        ...(body.isbn !== undefined ? { isbn: body.isbn.trim() } : {}),
        ...(body.title !== undefined ? { title: body.title.trim() } : {}),
        ...(body.author !== undefined ? { author: body.author.trim() } : {}),
        ...(body.publishedYear !== undefined ? { publishedYear: body.publishedYear } : {}),
        ...(body.availableCopies !== undefined ? { availableCopies: body.availableCopies } : {}),
      };

      books[index] = updated;
      return sendJson(res, 200, updated);
    }

    if (method === "DELETE") {
      if (index === -1) {
        return sendJson(res, 404, {
          status: 404,
          error: "Not Found",
          message: `Không tìm thấy sách với id = ${id}`,
          path: pathname,
        });
      }
      books.splice(index, 1);
      res.writeHead(204);
      return res.end();
    }
  }

  // POST /api/v1/books (tạo mới)
  if (method === "POST" && pathname === "/api/v1/books") {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, {
        status: 400,
        error: "Bad Request",
        message: err.message,
        path: pathname,
      });
    }

    const errors = validateBookPayload(body, false);
    if (errors.length > 0) {
      return sendJson(res, 400, {
        status: 400,
        error: "Bad Request",
        message: errors.join("; "),
        path: pathname,
      });
    }

    const cleanIsbn = body.isbn.trim();
    if (books.some((b) => b.isbn === cleanIsbn)) {
      return sendJson(res, 409, {
        status: 409,
        error: "Conflict",
        message: `ISBN '${cleanIsbn}' đã tồn tại`,
        path: pathname,
      });
    }

    const created = {
      id: nextId++,
      isbn: cleanIsbn,
      title: body.title.trim(),
      author: body.author.trim(),
      publishedYear: body.publishedYear,
      availableCopies: body.availableCopies,
    };

    books.push(created);
    return sendJson(res, 201, created, {
      Location: `/api/v1/books/${created.id}`,
    });
  }

  return sendJson(res, 404, {
    status: 404,
    error: "Not Found",
    message: `Không tìm thấy endpoint ${method} ${pathname}`,
    path: pathname,
  });
});

server.listen(PORT, () => {
  console.log(`Books Mock API đang chạy tại http://localhost:${PORT}/api/v1/books`);
});