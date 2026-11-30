export default {
  routes: [
    {
      method: 'GET',
      path: '/ranking',
      handler: 'ranking.getRanking',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'GET',
      path: '/ranking/progress',
      handler: 'ranking.getProgress',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'POST',
      path: '/ranking/progress',
      handler: 'ranking.updateProgress',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'POST',
      path: '/ranking/start-course',
      handler: 'ranking.startCourse',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'POST',
      path: '/ranking/reset-course',
      handler: 'ranking.resetCourse',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'POST',
      path: '/ranking/update-profile',
      handler: 'ranking.updateProfile',
      config: {
        policies: [],
        middlewares: [],
      },
    },
  ],
};
