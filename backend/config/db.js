import mongoose from "mongoose";

export const connectDB = async () => {
  await mongoose
    .connect(
      "mongodb://shreyas360442_db_user:0jotsBOAxLFRaDgc@ac-ti0fmf6-shard-00-00.gbk83nr.mongodb.net:27017,ac-ti0fmf6-shard-00-01.gbk83nr.mongodb.net:27017,ac-ti0fmf6-shard-00-02.gbk83nr.mongodb.net:27017/Expense?ssl=true&replicaSet=atlas-x1r3r1-shard-0&authSource=admin&appName=Cluster0",
    )
    .then(() => console.log("DB CONNECTED"))
    .catch((err) => console.error("DB CONNECTION FAILED:", err.message));
};
