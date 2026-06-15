const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    currentStudent: null,
    tasks: [],
    students: [],
    selectedTask: null,
    remark: '',
    recentCheckins: [],
    showModal: false,
    bindStudent: null,
    className: ''
  },

  onLoad: function (options) {
    this.loadData();
  },

  onShow: function () {
    this.loadData();
  },

  loadData: function () {
    Promise.all([
      this.loadTasks(),
      this.loadStudents(),
      this.loadRecentCheckins()
    ]).then(() => {
      this.getCurrentStudent();
    }).catch(err => {
      console.error('加载数据失败', err);
    });
  },

  loadTasks: function () {
    return db.collection('tasks').get().then(res => {
      this.setData({ tasks: res.data });
    });
  },

  loadStudents: function () {
    return db.collection('students').get().then(res => {
      this.setData({ students: res.data });
    });
  },

  loadRecentCheckins: function () {
    return db.collection('checkins')
      .orderBy('checkinTime', 'desc')
      .limit(10)
      .get().then(res => {
        this.setData({ recentCheckins: res.data });
      });
  },

  getCurrentStudent: function () {
    if (app.globalData.student) {
      this.setData({ currentStudent: app.globalData.student });
    }
  },

  selectTask: function (e) {
    const task = e.currentTarget.dataset.task;
    this.setData({ selectedTask: task });
  },

  onRemarkInput: function (e) {
    this.setData({ remark: e.detail.value });
  },

  handleCheckin: function () {
    const { selectedTask, currentStudent, remark } = this.data;
    
    if (!selectedTask || !currentStudent) {
      wx.showToast({ title: '请先选择任务和绑定学生', icon: 'none' });
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    db.collection('checkins')
      .where({
        studentId: currentStudent._id,
        taskId: selectedTask._id,
        checkinTime: db.command.gte(today)
      })
      .get().then(res => {
        if (res.data.length > 0) {
          wx.showToast({ title: '今日该任务已打卡', icon: 'none' });
          return;
        }

        this.createCheckin(selectedTask, currentStudent, remark);
      }).catch(err => {
        console.error('检查打卡记录失败', err);
      });
  },

  createCheckin: function (task, student, remark) {
    wx.showLoading({ title: '打卡中...' });

    const checkinData = {
      studentId: student._id,
      studentName: student.name,
      taskId: task._id,
      taskName: task.taskName,
      score: task.baseScore,
      checkinTime: new Date(),
      remark: remark || ''
    };

    db.collection('checkins').add({
      data: checkinData
    }).then(res => {
      return db.collection('students').doc(student._id).update({
        data: {
          totalScore: db.command.inc(task.baseScore)
        }
      });
    }).then(() => {
      wx.hideLoading();
      wx.showToast({
        title: `打卡成功！+${task.baseScore}分`,
        icon: 'success'
      });
      
      this.setData({ 
        selectedTask: null, 
        remark: '' 
      });
      
      this.loadRecentCheckins();
      this.getCurrentStudent();
    }).catch(err => {
      wx.hideLoading();
      console.error('打卡失败', err);
      wx.showToast({ title: '打卡失败', icon: 'none' });
    });
  },

  getTaskIcon: function (taskName) {
    const icons = {
      '扫地': '🧹',
      '擦黑板': '🖊️',
      '倒垃圾': '🗑️',
      '擦窗户': '🪟',
      '整理图书': '📚',
      '拖地': '🧽'
    };
    return icons[taskName] || '✅';
  },

  formatTime: function (date) {
    if (!date) return '';
    const d = new Date(date);
    return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  },

  showBindModal: function () {
    this.setData({ showModal: true });
  },

  hideModal: function () {
    this.setData({ showModal: false });
  },

  stopPropagation: function () {},

  onStudentChange: function (e) {
    const index = e.detail.value;
    this.setData({ bindStudent: this.data.students[index] });
  },

  onClassNameInput: function (e) {
    this.setData({ className: e.detail.value });
  },

  confirmBind: function () {
    const { bindStudent, className } = this.data;
    
    if (!bindStudent) {
      wx.showToast({ title: '请选择学生', icon: 'none' });
      return;
    }

    const updateData = { name: bindStudent.name };
    if (className) {
      updateData.className = className;
    }

    db.collection('students').doc(bindStudent._id).update({
      data: updateData
    }).then(() => {
      app.globalData.student = { ...bindStudent, className };
      this.setData({ 
        currentStudent: { ...bindStudent, className },
        showModal: false 
      });
      wx.showToast({ title: '绑定成功', icon: 'success' });
    }).catch(err => {
      console.error('绑定失败', err);
      wx.showToast({ title: '绑定失败', icon: 'none' });
    });
  },

  viewAllHistory: function () {
    wx.showToast({ title: '查看全部记录', icon: 'none' });
  },

  goToDetail: function (e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/record_detail/record_detail?id=${id}`
    });
  }
});
