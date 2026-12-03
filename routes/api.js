'use strict';
const crypto = require('crypto');

module.exports = function (app) {
  let issuesDB = {};

  app.route('/api/issues/:project')
  
    .get(function (req, res) {
      let project = req.params.project;
      let issues = issuesDB[project] || [];
      let filters = req.query;

      if (Object.keys(filters).length > 0) {
        issues = issues.filter(issue => {
          for (let key in filters) {
            if (key === 'open') {
              let boolVal = filters[key] === 'true';
              if (issue.open !== boolVal) return false;
            } else {
              if (String(issue[key]) !== String(filters[key])) return false;
            }
          }
          return true;
        });
      }

      return res.json(issues);
    })
    
    .post(function (req, res) {
      let project = req.params.project;
      const { issue_title, issue_text, created_by, assigned_to, status_text } = req.body;

      if (!issue_title || !issue_text || !created_by) {
        return res.json({ error: 'required field(s) missing' });
      }

      const newIssue = {
        _id: crypto.randomBytes(12).toString('hex'),
        issue_title,
        issue_text,
        created_by,
        assigned_to: assigned_to || '',
        status_text: status_text || '',
        created_on: new Date().toISOString(),
        updated_on: new Date().toISOString(),
        open: true
      };

      if (!issuesDB[project]) {
        issuesDB[project] = [];
      }
      issuesDB[project].push(newIssue);

      return res.json(newIssue);
    })
    
    .put(function (req, res) {
      let project = req.params.project;
      const { _id, ...updateFields } = req.body;

      if (!_id) {
        return res.json({ error: 'missing _id' });
      }

      let validUpdates = {};
      for (let key in updateFields) {
        if (updateFields[key] !== '' && updateFields[key] !== undefined) {
          validUpdates[key] = key === 'open' ? (updateFields[key] === 'false' || updateFields[key] === false ? false : true) : updateFields[key];
        }
      }

      if (Object.keys(validUpdates).length === 0) {
        return res.json({ error: 'no update field(s) sent', '_id': _id });
      }

      let projectIssues = issuesDB[project] || [];
      let issueIndex = projectIssues.findIndex(item => item._id === _id);

      if (issueIndex === -1) {
        return res.json({ error: 'could not update', '_id': _id });
      }

      projectIssues[issueIndex] = {
        ...projectIssues[issueIndex],
        ...validUpdates,
        updated_on: new Date().toISOString()
      };

      return res.json({ result: 'successfully updated', '_id': _id });
    })
    
    .delete(function (req, res) {
      let project = req.params.project;
      const { _id } = req.body;

      if (!_id) {
        return res.json({ error: 'missing _id' });
      }

      let projectIssues = issuesDB[project] || [];
      let issueIndex = projectIssues.findIndex(item => item._id === _id);

      if (issueIndex === -1) {
        return res.json({ error: 'could not delete', '_id': _id });
      }

      projectIssues.splice(issueIndex, 1);
      return res.json({ result: 'successfully deleted', '_id': _id });
    });
    
};