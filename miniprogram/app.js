App({
  onLaunch: function () {
    // 全局数据
    this.globalData = {
      // 云开发环境ID，需要用户在云开发控制台获取后填入
      env: "",
      // 当前登录用户信息
      userInfo: null,
      // 当前绑定的学生信息
      student: null
    };

    // 初始化云开发
    if (!wx.cloud) {
      console.error("请使用 2.2.3 或以上的基础库以使用云能力");
    } else {
      wx.cloud.init({
        env: this.globalData.env,
        traceUser: true,
      });
    }

    // 获取当前用户信息
    this.getUserInfo();
  },

  // 获取用户信息
  getUserInfo: function() {
    wx.getUserProfile({
      desc: '用于绑定学生信息',
      success: (res) => {
        this.globalData.userInfo = res.userInfo;
        // 尝试获取已绑定的学生信息
        this.getStudentByOpenid();
      },
      fail: () => {
        console.log('用户拒绝授权');
      }
    });
  },

  // 根据openid获取学生信息
  getStudentByOpenid: function() {
    const db = wx.cloud.database();
    db.collection('students').get().then(res => {
      if (res.data.length > 0) {
        this.globalData.student = res.data[0];
      }
    }).catch(err => {
      console.error('获取学生信息失败', err);
    });
  },

  // 全局方法：显示Toast提示
  showToast: function(title, icon = 'none') {
    wx.showToast({
      title: title,
      icon: icon,
      duration: 2000
    });
  }
});
