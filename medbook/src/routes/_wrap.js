const { httpError } = require("../errors");

/**
 * Bọc handler của router mới (C-08, S-05): lỗi nghiệp vụ (có statusCode) đi tiếp như cũ,
 * lỗi không lường trước được ghi log và trả "Lỗi máy chủ" — không lộ thông báo PostgreSQL.
 * Error handler chung trong server.js giữ nguyên cho 16 endpoint cũ.
 */
function wrap(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res);
    } catch (error) {
      if (error.statusCode) return next(error);
      console.error(error);
      next(httpError(500, "Lỗi máy chủ"));
    }
  };
}

module.exports = { wrap };
