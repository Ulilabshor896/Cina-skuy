// Penyimpanan gambar di cloud (Cloudinary). Server hosting gratis memakai file system sementara,
// jadi gambar tidak boleh disimpan di folder lokal.
function cloudinaryStorage() {
  const cloudinary = require("cloudinary").v2; // membaca CLOUDINARY_URL dari environment
  return {
    upload: (buffer) =>
      new Promise((resolve, reject) => {
        cloudinary.uploader
          .upload_stream({ folder: "hotel-nusantara/rooms", resource_type: "image" }, (err, r) => (err ? reject(err) : resolve(r.secure_url)))
          .end(buffer);
      }),
  };
}

function defaultStorage() {
  if (process.env.CLOUDINARY_URL) return cloudinaryStorage();
  return {
    upload: async () => {
      const e = new Error("Cloud storage belum dikonfigurasi (isi CLOUDINARY_URL)");
      e.status = 503;
      throw e;
    },
  };
}

module.exports = { defaultStorage };
