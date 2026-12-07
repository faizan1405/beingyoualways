// CommonJS entry wrapper for Hostinger LiteSpeed (lsnode.js) which loads the entry file via require().
import("./dist/src/index.js").catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
