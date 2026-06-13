const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");

admin.initializeApp();

const db = admin.firestore();

exports.sendNewsNotification = onDocumentCreated(
  "news/{newsId}",
  async (event) => {
    try {
      const news = event.data.data();

      const tokensSnapshot = await db.collection("fcmTokens").get();

      const tokens = tokensSnapshot.docs.map((doc) => doc.data().token);

      if (!tokens.length) {
        console.log("No FCM tokens found");
        return;
      }

      const message = {
        notification: {
          title: news.title || "خبر جديد",
          body: news.summary || news.description || "",
        },

        data: {
          newsId: event.params.newsId,
          slug: news.slug || "",
        },

        webpush: {
          notification: {
            icon: "/images/logo.jpeg",
            badge: "/images/logo.jpeg",
          },

          fcmOptions: {
            link: news.slug
              ? `https://mnlebnen.com/news/${news.slug}`
              : "https://mnlebnen.com",
          },
        },

        tokens,
      };

      const response = await admin.messaging().sendEachForMulticast(
        message
      );

      console.log(
        `Success: ${response.successCount}, Failed: ${response.failureCount}`
      );

      // حذف التوكنات المعطلة
      const invalidTokens = [];

      response.responses.forEach((resp, index) => {
        if (!resp.success) {
          const code = resp.error?.code;

          if (
            code === "messaging/registration-token-not-registered" ||
            code === "messaging/invalid-registration-token"
          ) {
            invalidTokens.push(tokens[index]);
          }
        }
      });

      if (invalidTokens.length) {
        const snapshot = await db.collection("fcmTokens").get();

        const deletes = [];

        snapshot.forEach((doc) => {
          if (invalidTokens.includes(doc.data().token)) {
            deletes.push(doc.ref.delete());
          }
        });

        await Promise.all(deletes);
      }

      return response;
    } catch (err) {
      console.error(err);
      return null;
    }
  }
);