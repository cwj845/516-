const db = wx.cloud.database();

Page({
  data: {
    students: [],
    classList: ['全部班级'],
    filterType: 'all',
    selectedClass: '',
    showDetail: false,
    selectedStudent: null,
    studentCheckins: []
  },

  onLoad: function (options) {
    this.loadStudents();
    this.loadClasses();
  },

  onShow: function () {
    this.loadStudents();
  },

  loadStudents: function () {
    let query = db.collection('students').orderBy('totalScore', 'desc');
    
    if (this.data.filterType === 'class' && this.data.selectedClass && this.data.selectedClass !== '全部班级') {
      query = query.where({ className: this.data.selectedClass });
    }

    query.get().then(res => {
      this.setData({ students: res.data });
    }).catch(err => {
      console.error('加载学生列表失败', err);
    });
  },

  loadClasses: function () {
    db.collection('students').field({ className: true }).get().then(res => {
      const classes = [...new Set(res.data.map(item => item.className).filter(Boolean))];
      this.setData({ classList: ['全部班级', ...classes] });
    }).catch(err => {
      console.error('加载班级列表失败', err);
    });
  },

  setFilter: function (e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ 
      filterType: type,
      selectedClass: type === 'class' ? '' : ''
    });
    this.loadStudents();
  },

  onClassChange: function (e) {
    const index = e.detail.value;
    const className = this.data.classList[index];
    this.setData({ 
      selectedClass: className === '全部班级' ? '' : className 
    });
    this.loadStudents();
  },

  refreshData: function () {
    wx.showLoading({ title: '刷新中...' });
    Promise.all([this.loadStudents(), this.loadClasses()]).then(() => {
      wx.hideLoading();
      wx.showToast({ title: '刷新成功', icon: 'success' });
    }).catch(() => {
      wx.hideLoading();
    });
  },

  showStudentDetail: function (e) {
    const student = e.currentTarget.dataset.student;
    this.setData({ 
      selectedStudent: student,
      showDetail: true 
    });
    this.loadStudentCheckins(student._id);
  },

  hideDetail: function () {
    this.setData({ showDetail: false });
  },

  stopPropagation: function () {},

  loadStudentCheckins: function (studentId) {
    db.collection('checkins')
      .where({ studentId })
      .orderBy('checkinTime', 'desc')
      .get().then(res => {
        this.setData({ studentCheckins: res.data });
      }).catch(err => {
        console.error('加载打卡记录失败', err);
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
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
});
