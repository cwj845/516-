const db = wx.cloud.database();

Page({
  data: {
    record: null,
    tasks: [],
    editTask: null,
    editScore: null,
    editRemark: null,
    showConfirm: false
  },

  onLoad: function (options) {
    const id = options.id;
    if (id) {
      this.loadRecord(id);
      this.loadTasks();
    }
  },

  loadRecord: function (id) {
    wx.showLoading({ title: '加载中...' });
    db.collection('checkins').doc(id).get().then(res => {
      this.setData({ record: res.data });
      wx.hideLoading();
    }).catch(err => {
      wx.hideLoading();
      console.error('加载记录失败', err);
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  loadTasks: function () {
    db.collection('tasks').get().then(res => {
      this.setData({ tasks: res.data });
    }).catch(err => {
      console.error('加载任务列表失败', err);
    });
  },

  onTaskChange: function (e) {
    const index = e.detail.value;
    this.setData({ editTask: this.data.tasks[index] });
  },

  onScoreInput: function (e) {
    const score = parseInt(e.detail.value) || 0;
    this.setData({ editScore: score });
  },

  decreaseScore: function () {
    const currentScore = this.data.editScore || this.data.record?.score || 0;
    if (currentScore > 0) {
      this.setData({ editScore: currentScore - 1 });
    }
  },

  increaseScore: function () {
    const currentScore = this.data.editScore || this.data.record?.score || 0;
    this.setData({ editScore: currentScore + 1 });
  },

  onRemarkInput: function (e) {
    this.setData({ editRemark: e.detail.value });
  },

  updateRecord: function () {
    const { record, editTask, editScore, editRemark } = this.data;
    
    if (!record) return;

    const updateData = {};
    let scoreChange = 0;

    if (editTask && editTask.taskName !== record.taskName) {
      updateData.taskId = editTask._id;
      updateData.taskName = editTask.taskName;
      updateData.score = editTask.baseScore;
      scoreChange = editTask.baseScore - record.score;
    }

    if (editScore !== null && editScore !== record.score) {
      updateData.score = editScore;
      scoreChange = editScore - record.score;
    }

    if (editRemark !== undefined && editRemark !== record.remark) {
      updateData.remark = editRemark;
    }

    if (Object.keys(updateData).length === 0) {
      wx.showToast({ title: '未修改任何内容', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '保存中...' });

    Promise.all([
      db.collection('checkins').doc(record._id).update({ data: updateData }),
      scoreChange !== 0 ? db.collection('students').doc(record.studentId).update({
        data: { totalScore: db.command.inc(scoreChange) }
      }) : Promise.resolve()
    ]).then(() => {
      wx.hideLoading();
      wx.showToast({ title: '修改成功', icon: 'success' });
      
      this.loadRecord(record._id);
      this.setData({ editTask: null, editScore: null, editRemark: null });
    }).catch(err => {
      wx.hideLoading();
      console.error('修改失败', err);
      wx.showToast({ title: '修改失败', icon: 'none' });
    });
  },

  showDeleteConfirm: function () {
    this.setData({ showConfirm: true });
  },

  hideConfirm: function () {
    this.setData({ showConfirm: false });
  },

  stopPropagation: function () {},

  deleteRecord: function () {
    const { record } = this.data;
    
    if (!record) return;

    wx.showLoading({ title: '删除中...' });

    Promise.all([
      db.collection('checkins').doc(record._id).remove(),
      db.collection('students').doc(record.studentId).update({
        data: { totalScore: db.command.inc(-record.score) }
      })
    ]).then(() => {
      wx.hideLoading();
      wx.showToast({ title: '删除成功', icon: 'success' });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }).catch(err => {
      wx.hideLoading();
      console.error('删除失败', err);
      wx.showToast({ title: '删除失败', icon: 'none' });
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
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
});
